import type { Group, Object3D, Quaternion, Vector3 } from 'three'
import type { IndustrialQuality } from './industrialMaterials'

export type TechnicalFact = { key: string; value: string; sourceUrl: string }
export type Coordinates = [number, number, number]
export type ComponentTransform = {
  position: Coordinates
  quaternion: [number, number, number, number]
  scale: Coordinates
}
export type AssemblyComponent = {
  id: string
  sourcePath: string
  name: string
  spread: Coordinates
  originalTransform?: ComponentTransform
}
export type CadComponent = AssemblyComponent & {
  dimensionsMm: Coordinates
  technical: TechnicalFact[]
  groupId?: string
  instanceId?: string
}
export type CadEngineering = {
  assetRevision: string
  assemblyRevision: string
  coordinateSystem: 'RH_Y_UP'
  scaleToMeters: 1
  accuracy: 'synthetic' | 'engineering-reviewed' | 'external-reference'
  validationStatus: 'ILLUSTRATIVE' | 'VERIFIED' | 'PENDING_REVIEW'
  access: 'test-only' | 'local-evaluation' | 'restricted'
  configuration?: { code: string; revision: string }
  groups?: { id: string; parentId?: string; name: string }[]
}
export type CadEntry = {
  id: string
  name: string
  family: string
  mounting: string
  dimensionsMm: [number, number, number]
  triangles: number
  bytes: number
  glbSha256: string
  source: {
    catalogUrl: string
    downloadUrl: string
    stepFile: string
    stepSha256: string
    archiveSha256: string
    archiveRetrievedAt: string
    useStatus: 'internal-evaluation'
  }
  conversion: {
    unit: 'meter'
    linearDeflectionMm: number
    maxScaleErrorMm: number
  }
  components: CadComponent[]
  canExplode: boolean
  engineering?: CadEngineering
}
export type EducationalComponent = AssemblyComponent & {
  concept: string | null
  materials: string[]
}
export type EducationalEntry = Pick<
  CadEntry,
  'id' | 'name' | 'triangles' | 'bytes' | 'glbSha256' | 'canExplode'
> & {
  classification: 'EDUCATIONAL'
  revision: string
  components: EducationalComponent[]
}
export type ModelComponent = {
  id: string
  name: string
  object: Object3D
  origin: Vector3
  orientation: Quaternion
  scale: Vector3
  spread?: Coordinates
  cad?: CadComponent
}
export type ModelCapabilities = {
  rotation: boolean
  zoom: boolean
  assemblySelection: boolean
  componentSelection: boolean
  explodedView: boolean
  isolation: boolean
  visibility: boolean
  transparency: boolean
  sectionView: boolean
  verifiedMeasurements: boolean
}
export type LocalModel = {
  root: Group
  components: ModelComponent[]
  meshOwners: Map<Object3D, string>
  fileName: string
  industrialQuality?: IndustrialQuality
  capabilities: ModelCapabilities
  cad?: CadEntry
  educational?: EducationalEntry
}
export type CameraAction =
  | 'reset'
  | 'zoomIn'
  | 'zoomOut'
  | 'front'
  | 'side'
  | 'top'
  | 'isometric'
  | 'fit'
export type CameraCommand = {
  action: CameraAction
  sequence: number
  targetId?: string
}

export type NavigationMode = 'orbit' | 'pan'
