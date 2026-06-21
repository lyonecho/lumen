import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props {
  children: ReactNode
}
interface State {
  error: Error | null
}

/**
 * Catches render-time crashes so a single bad component (or corrupted persisted
 * state) can't white-screen the whole app, and offers a one-click reset that
 * clears local data.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Lumen crashed:', error, info)
  }

  handleReset = () => {
    try {
      localStorage.removeItem('lumen.v1')
    } catch {
      /* ignore */
    }
    window.location.reload()
  }

  render() {
    if (this.state.error) {
      return (
        <div
          style={{
            minHeight: '100dvh',
            display: 'grid',
            placeItems: 'center',
            padding: 'var(--sp-9)',
            background: 'var(--bg-app)',
            color: 'var(--text-primary)',
          }}
        >
          <div className="card" style={{ maxWidth: 460, textAlign: 'center' }}>
            <div className="eyebrow" style={{ color: 'var(--band-critical)' }}>
              Something broke
            </div>
            <h1 className="section-title" style={{ marginBlock: 'var(--sp-4)' }}>
              Lumen hit an error
            </h1>
            <p className="muted" style={{ marginBottom: 'var(--sp-7)', fontSize: 'var(--fs-sm)' }}>
              The view failed to render. Resetting clears locally saved data and
              reloads from the seeded values — your imports live only in this
              browser, so this is safe.
            </p>
            <button className="btn btn-primary" onClick={this.handleReset}>
              Reset &amp; reload
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
