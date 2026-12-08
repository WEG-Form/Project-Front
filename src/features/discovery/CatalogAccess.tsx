import { LockKeyhole, LogOut } from 'lucide-react'
import { useId, useRef, useState, useSyncExternalStore } from 'react'
import type { FormEvent } from 'react'
import { usePreferences } from '../../app/PreferencesProvider'
import { catalogAccessMessages } from '../../locales/catalogAccessMessages'
import { CatalogAccessDenied, verifyCatalogAccess } from './api'
import {
  catalogAuthorization,
  setCatalogAuthorization,
  subscribeCatalogSession,
} from './catalogSession'

export function CatalogAccess({ labeled = false }: { labeled?: boolean }) {
  const { locale } = usePreferences()
  const labels = catalogAccessMessages[locale]
  const headingId = useId()
  const dialog = useRef<HTMLDialogElement>(null)
  const request = useRef<AbortController>(null)
  const [state, setState] = useState<'waiting' | 'invalid' | 'unavailable'>()
  const authorized = useSyncExternalStore(
    subscribeCatalogSession,
    catalogAuthorization,
  )

  async function unlock(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const password = String(new FormData(event.currentTarget).get('password'))
    if (!/^[A-Za-z0-9+/=_-]{32,64}$/.test(password)) {
      setState('invalid')
      return
    }
    const authorization = 'Basic ' + btoa('form-reader:' + password)
    const controller = new AbortController()
    request.current = controller
    setState('waiting')
    try {
      await verifyCatalogAccess(authorization, controller.signal)
      if (controller.signal.aborted) return
      setCatalogAuthorization(authorization)
      dialog.current?.close()
    } catch (error) {
      if (!controller.signal.aborted) {
        setState(
          error instanceof CatalogAccessDenied ? 'invalid' : 'unavailable',
        )
      }
    } finally {
      if (request.current === controller) request.current = null
    }
  }

  const label = authorized ? labels.signOut : labels.access
  const Icon = authorized ? LogOut : LockKeyhole
  return (
    <>
      <button
        className={
          labeled
            ? 'button button-primary'
            : 'button button-quiet catalog-access-trigger'
        }
        type="button"
        aria-label={label}
        title={label}
        onClick={() =>
          authorized ? setCatalogAuthorization() : dialog.current?.showModal()
        }
      >
        <Icon size={18} aria-hidden="true" />
        {labeled && label}
      </button>
      <dialog
        className="catalog-access-dialog"
        ref={dialog}
        aria-labelledby={headingId}
        onClose={() => {
          request.current?.abort()
          setState(undefined)
          dialog.current?.querySelector('form')?.reset()
        }}
      >
        <form onSubmit={unlock}>
          <h2 id={headingId}>{labels.access}</h2>
          <label>
            {labels.password}
            <input
              type="password"
              name="password"
              autoComplete="current-password"
              required
            />
          </label>
          {state && (
            <p role={state === 'waiting' ? 'status' : 'alert'}>
              {labels[state]}
            </p>
          )}
          <div className="catalog-access-actions">
            <button
              className="button button-quiet"
              type="button"
              onClick={() => dialog.current?.close()}
            >
              {labels.close}
            </button>
            <button
              className="button button-primary"
              disabled={state === 'waiting'}
            >
              {labels.access}
            </button>
          </div>
        </form>
      </dialog>
    </>
  )
}
