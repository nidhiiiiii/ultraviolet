import { Component, type ReactNode } from 'react';

interface Props {
    children: ReactNode;
}

interface State {
    hasError: boolean;
    message: string;
}

export class ErrorBoundary extends Component<Props, State> {
    constructor(props: Props) {
        super(props);
        this.state = { hasError: false, message: '' };
    }

    static getDerivedStateFromError(error: Error): State {
        return { hasError: true, message: error.message };
    }

    componentDidCatch(error: Error, info: { componentStack: string }) {
        console.error('Aura ErrorBoundary caught:', error, info.componentStack);
    }

    render() {
        if (this.state.hasError) {
            return (
                <div style={{
                    display: 'flex', flexDirection: 'column', alignItems: 'center',
                    justifyContent: 'center', minHeight: '100vh', padding: '24px', textAlign: 'center',
                    fontFamily: 'system-ui, sans-serif',
                }}>
                    <div style={{ fontSize: '3rem', marginBottom: '16px' }}>😔</div>
                    <h2 style={{ marginBottom: '8px' }}>Something went wrong</h2>
                    <p style={{ color: '#888', marginBottom: '24px', fontSize: '0.9rem' }}>
                        Your data is safe. Try refreshing the app.
                    </p>
                    <button
                        onClick={() => { this.setState({ hasError: false, message: '' }); window.location.reload(); }}
                        style={{
                            padding: '12px 24px', borderRadius: '12px', border: 'none',
                            background: 'linear-gradient(135deg, #ff477e, #7b2cbf)',
                            color: 'white', fontWeight: 600, fontSize: '1rem', cursor: 'pointer',
                        }}
                    >
                        Refresh App
                    </button>
                    {import.meta.env.DEV && (
                        <pre style={{ marginTop: '16px', fontSize: '0.75rem', color: '#aaa', maxWidth: '600px', textAlign: 'left' }}>
                            {this.state.message}
                        </pre>
                    )}
                </div>
            );
        }
        return this.props.children;
    }
}
