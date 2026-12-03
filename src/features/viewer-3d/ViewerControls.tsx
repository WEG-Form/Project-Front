import {
  Box,
  CircleDotDashed,
  Camera,
  Layers3,
  Maximize,
  Minus,
  Move,
  Plus,
  RotateCcw,
  Rotate3d,
  Focus,
  ScanLine,
  SquareDashed,
} from 'lucide-react'
import { Fragment, useId, useState } from 'react'
import { usePreferences } from '../../app/PreferencesProvider'
import { viewerMessages } from '../../locales/viewerMessages'
import type { CameraAction, ModelCapabilities, NavigationMode } from './model'

const presets = ['front', 'side', 'top', 'isometric', 'fit'] as const
export type ViewMode = 'assembled' | 'exploded' | 'isolated' | 'transparent'

type ToolsProps = {
  capabilities: ModelCapabilities
  navigation: NavigationMode
  setNavigation: (mode: NavigationMode) => void
  control: (action: CameraAction) => void
  fullscreen: boolean
  changeFullscreen: () => void
}

export function ViewerTools({
  capabilities,
  navigation,
  setNavigation,
  control,
  fullscreen,
  changeFullscreen,
}: ToolsProps) {
  const { locale, t } = usePreferences()
  const labels = viewerMessages[locale]
  const fullLabel = fullscreen ? labels.exitFullscreen : labels.fullscreen
  return (
    <div className="viewer-controls" role="group" aria-label={labels.controls}>
      {capabilities.rotation && (
        <>
          <button
            type="button"
            aria-pressed={navigation === 'orbit'}
            aria-label={labels.orbit}
            title={labels.orbit}
            onClick={() => setNavigation('orbit')}
          >
            <Rotate3d size={19} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-pressed={navigation === 'pan'}
            aria-label={labels.pan}
            title={labels.pan}
            onClick={() => setNavigation('pan')}
          >
            <Move size={19} aria-hidden="true" />
          </button>
        </>
      )}
      {capabilities.zoom && (
        <>
          <button
            type="button"
            aria-label={t.zoomIn}
            title={t.zoomIn}
            onClick={() => control('zoomIn')}
          >
            <Plus size={19} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label={t.zoomOut}
            title={t.zoomOut}
            onClick={() => control('zoomOut')}
          >
            <Minus size={19} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label={labels.fit}
            title={labels.fit}
            onClick={() => control('fit')}
          >
            <Focus size={19} aria-hidden="true" />
          </button>
        </>
      )}
      {capabilities.rotation && (
        <div className="viewer-camera-picker" title={labels.camera}>
          <Camera size={19} aria-hidden="true" />
          <select
            aria-label={labels.camera}
            defaultValue=""
            onChange={(event) => {
              const action = presets.find(
                (view) => view === event.currentTarget.value,
              )
              if (action) control(action)
            }}
          >
            <option value="" disabled>
              {labels.camera}
            </option>
            {presets.map((view) => (
              <option key={view} value={view}>
                {labels[view]}
              </option>
            ))}
          </select>
        </div>
      )}
      <button
        type="button"
        aria-label={fullLabel}
        title={fullLabel}
        onClick={changeFullscreen}
      >
        <Maximize size={18} aria-hidden="true" />
      </button>
      <button
        type="button"
        aria-label={t.reset}
        title={t.reset}
        onClick={() => control('reset')}
      >
        <RotateCcw size={18} aria-hidden="true" />
      </button>
    </div>
  )
}

type ModesProps = {
  capabilities: ModelCapabilities
  hasSelection: boolean
  canIsolateSelection: boolean
  status: 'loading' | 'ready' | 'fallback'
  assembled: boolean
  explosion: number
  isolated: boolean
  transparent: boolean
  transparentHousing?: boolean
  setMode: (mode: ViewMode) => void
  setExplosion: (level: number) => void
}

export function ViewerModes({
  capabilities,
  hasSelection,
  canIsolateSelection,
  status,
  assembled,
  explosion,
  isolated,
  transparent,
  transparentHousing,
  setMode,
  setExplosion,
}: ModesProps) {
  const { locale, t } = usePreferences()
  const labels = viewerMessages[locale]
  const descriptionId = useId()
  const [noticeMode, setNoticeMode] = useState<string>()
  const active = status === 'ready'
  const missingPart = hasSelection ? undefined : labels.selectPart
  const modes = [
    { id: 'assembled', name: t.cadAssembled, Icon: Box, selected: assembled },
    {
      id: 'exploded',
      name: t.cadExploded,
      Icon: Layers3,
      selected: explosion === 1,
      reason: capabilities.explodedView ? undefined : labels.separatedOnly,
    },
    {
      id: 'isolated',
      name: labels.isolatedMode,
      Icon: CircleDotDashed,
      selected: isolated,
      reason: capabilities.isolation
        ? (missingPart ?? (!canIsolateSelection ? labels.show : undefined))
        : labels.separatedOnly,
    },
    {
      id: 'section',
      name: labels.sectionMode,
      Icon: ScanLine,
      selected: false,
      reason: labels.noSection,
    },
    {
      id: 'transparent',
      name: labels.transparentMode,
      Icon: SquareDashed,
      selected: transparent,
      reason: capabilities.transparency
        ? transparentHousing
          ? undefined
          : missingPart
        : labels.separatedOnly,
    },
  ] as const
  const notice = modes.find((mode) => mode.id === noticeMode)
  const detail = notice && 'reason' in notice ? notice.reason : undefined
  return (
    <div className="viewer-mode-dock">
      {capabilities.explodedView && active && (
        <label className="viewer-range">
          <span>{labels.explosion}</span>
          <input
            type="range"
            min="0"
            max="100"
            value={Math.round(explosion * 100)}
            onChange={(event) => {
              setNoticeMode(undefined)
              setExplosion(event.currentTarget.valueAsNumber / 100)
            }}
          />
          <output>{Math.round(explosion * 100)}%</output>
        </label>
      )}
      <div className="viewer-modes" role="group" aria-label={t.cadViewMode}>
        {modes.map(({ id, name, Icon, selected, ...mode }) => {
          const reason =
            ('reason' in mode && mode.reason) ||
            (status === 'loading'
              ? t.loading
              : status === 'fallback'
                ? t.fallback
                : undefined)
          return (
            <Fragment key={id}>
              <button
                type="button"
                aria-pressed={selected}
                aria-disabled={Boolean(reason)}
                aria-describedby={reason ? descriptionId + '-' + id : undefined}
                title={reason || name}
                onClick={() => {
                  setNoticeMode(reason ? id : undefined)
                  if (!reason && id !== 'section') setMode(id)
                }}
              >
                <Icon size={19} aria-hidden="true" />
                <span>{name}</span>
              </button>
              {reason && (
                <span className="sr-only" id={descriptionId + '-' + id}>
                  {reason}
                </span>
              )}
            </Fragment>
          )
        })}
      </div>
      <p className="viewer-mode-note" role="status">
        {detail ||
          (active && !capabilities.componentSelection
            ? labels.separatedOnly
            : '')}
      </p>
    </div>
  )
}
