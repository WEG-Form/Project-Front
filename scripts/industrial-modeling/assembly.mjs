import { Group, Mesh } from 'three'
import { consolidate } from '../motorGeometry.mjs'
import { setFinishUv } from '../industrialTexture.mjs'
import { componentBuilders, componentParameters } from './components.mjs'
import { createIndustrialMaterials, industrialFinishes } from './materials.mjs'
import {
  count,
  educationalBudgets,
  requireValue,
  tuple,
} from './validation.mjs'

const identifier = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$/
const text = (value) =>
  typeof value === 'string' && value.trim().length > 0 && value.length <= 512
const isId = (value) => typeof value === 'string' && identifier.test(value)

function transform(node) {
  const position = tuple(node.position ?? [0, 0, 0], 3, 'position')
  const quaternion = tuple(node.quaternion ?? [0, 0, 0, 1], 4, 'quaternion')
  requireValue(
    Math.abs(Math.hypot(...quaternion) - 1) < 1e-6,
    'normalized quaternion',
  )
  const scale = tuple(node.scale ?? [1, 1, 1], 3, 'scale')
  requireValue(
    scale.every((value) => value >= 1e-6),
    'positive proportions',
  )
  return { position, quaternion, scale }
}

export function validateMotorDefinition(definition) {
  requireValue(definition && typeof definition === 'object', 'definition')
  requireValue(
    isId(definition.id) &&
      isId(definition.family) &&
      isId(definition.revision) &&
      text(definition.name) &&
      text(definition.rootName) &&
      text(definition.construction),
    'motor identity',
  )
  requireValue(
    ['baseline', 'studio'].includes(definition.detail),
    'detail level',
  )
  requireValue(
    definition.accuracy?.classification === 'EDUCATIONAL' &&
      definition.accuracy.dimensions === 'illustrative' &&
      definition.accuracy.measurementEligible === false,
    'educational accuracy boundary',
  )
  requireValue(
    definition.capabilities?.verifiedMeasurements === false,
    'measurement capability',
  )
  for (const key of [
    'componentSelection',
    'explodedView',
    'isolation',
    'transparency',
  ])
    requireValue(
      typeof definition.capabilities[key] === 'boolean',
      `capability ${key}`,
    )
  requireValue(
    Array.isArray(definition.references) &&
      definition.references.length > 0 &&
      definition.references.length <= 32,
    'documentary references',
  )
  const references = new Set()
  for (const reference of definition.references) {
    requireValue(
      isId(reference.id) &&
        !references.has(reference.id) &&
        text(reference.document) &&
        text(reference.scope),
      'reference identity and scope',
    )
    const url = new URL(reference.url)
    requireValue(
      url.protocol === 'https:' && !url.username && !url.password,
      'public reference URL',
    )
    references.add(reference.id)
  }
  requireValue(
    Array.isArray(definition.limitations) &&
      definition.limitations.length > 0 &&
      definition.limitations.every(text),
    'known limitations',
  )
  requireValue(Array.isArray(definition.components), 'components')
  count(definition.components.length, 'component count', 1, 128)
  const groups = definition.groups ?? []
  requireValue(Array.isArray(groups) && groups.length <= 32, 'groups')
  const ids = new Set()
  const parents = new Map()
  for (const node of [...groups, ...definition.components]) {
    requireValue(isId(node.id) && !ids.has(node.id), 'unique node identifier')
    ids.add(node.id)
    transform(node)
    if (node.parentId !== undefined)
      requireValue(isId(node.parentId), 'parent identifier')
  }
  for (const group of groups) parents.set(group.id, group.parentId)
  for (const node of [...groups, ...definition.components]) {
    let parent = node.parentId
    const visited = new Set([node.id])
    while (parent !== undefined) {
      requireValue(
        parents.has(parent) && !visited.has(parent),
        'acyclic group hierarchy',
      )
      visited.add(parent)
      parent = parents.get(parent)
    }
  }
  for (const component of definition.components) {
    requireValue(
      Object.hasOwn(componentBuilders, component.builder),
      'supported component builder',
    )
    const parameters = component.parameters ?? {}
    requireValue(
      parameters &&
        typeof parameters === 'object' &&
        !Array.isArray(parameters) &&
        Object.keys(parameters).every((key) =>
          componentParameters[component.builder].includes(key),
        ),
      'component parameters',
    )
    tuple(component.spread, 3, 'disassembly vector')
    tuple(component.pivot ?? [0, 0, 0], 3, 'pivot')
    requireValue(
      component.concept === null || isId(component.concept),
      'catalog concept',
    )
    if (component.materials !== undefined)
      requireValue(
        component.materials &&
          typeof component.materials === 'object' &&
          !Array.isArray(component.materials) &&
          Object.entries(component.materials).every(
            ([source, target]) =>
              Object.hasOwn(industrialFinishes, source) &&
              Object.hasOwn(industrialFinishes, target),
          ),
        'component material mapping',
      )
  }
  return definition
}

// Groups describe assembly structure. Only leaf component nodes own meshes.
export function buildMotor(definition) {
  validateMotorDefinition(definition)
  const studio = definition.detail === 'studio'
  const budget = educationalBudgets[definition.detail]
  const materials = createIndustrialMaterials(
    definition.detail,
    definition.materials,
  )
  const root = new Group()
  root.name = definition.rootName
  const groups = new Map()
  const components = []
  let triangles = 0,
    meshes = 0
  const pose = (group, node) => {
    const value = transform(node)
    group.position.set(...value.position)
    group.quaternion.set(...value.quaternion)
    group.scale.set(...value.scale)
    return value
  }
  const parent = (node) =>
    node.parentId === undefined ? root : groups.get(node.parentId)
  const sourcePath = (node) => {
    const indices = []
    while (node !== root) {
      indices.unshift(node.parent.children.indexOf(node))
      node = node.parent
    }
    return `0.${indices.join('.')}`
  }
  const dispose = () => {
    root.traverse((node) => node.geometry?.dispose())
    Object.values(materials).forEach((material) => material.dispose())
  }
  try {
    // Materialize groups first, then connect them; input order does not constrain parents.
    for (const node of definition.groups ?? []) {
      const group = new Group()
      group.name = node.id
      pose(group, node)
      groups.set(node.id, group)
    }
    for (const node of definition.groups ?? [])
      parent(node).add(groups.get(node.id))
    for (const node of definition.components) {
      const group = new Group()
      group.name = node.id
      const originalTransform = pose(group, node)
      group.userData.cadComponentId = node.id
      const surfaces = new Map()
      const pending = []
      try {
        componentBuilders[node.builder](
          (finish, geometry) => {
            pending.push(geometry)
            const mapped = node.materials?.[finish] ?? finish
            requireValue(Object.hasOwn(materials, mapped), 'component material')
            const shapes = surfaces.get(mapped) ?? []
            const pivot = node.pivot ?? [0, 0, 0]
            if (pivot.some((value) => value !== 0))
              geometry.translate(...pivot.map((value) => -value))
            shapes.push(geometry)
            surfaces.set(mapped, shapes)
          },
          { ...node.parameters, detail: definition.detail },
        )
        for (const [finish, shapes] of surfaces) {
          const geometry = consolidate(
            studio ? shapes.map((shape) => setFinishUv(shape, finish)) : shapes,
            studio,
          )
          triangles += geometry.index.count / 3
          meshes++
          const mesh = new Mesh(geometry, materials[finish])
          mesh.name = `${node.id}-${finish}`
          group.add(mesh)
          requireValue(
            triangles <= budget.triangles && meshes <= budget.meshes,
            'educational assembly budget',
          )
        }
      } catch (error) {
        pending.forEach((geometry) => geometry.dispose())
        group.traverse((child) => child.geometry?.dispose())
        throw error
      }
      requireValue(group.children.length > 0, 'renderable component')
      parent(node).add(group)
      components.push({
        id: node.id,
        sourcePath: sourcePath(group),
        name: node.id,
        spread: node.spread,
        concept: node.concept,
        materials: [...surfaces.keys()],
        originalTransform,
      })
    }
    return { root, components, triangles, meshes, dispose }
  } catch (error) {
    dispose()
    throw error
  }
}
