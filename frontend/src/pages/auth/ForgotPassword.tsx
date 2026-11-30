import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { solicitarCodigoRecuperacion } from '../../services/auth.service';
import './ForgotPassword.css';

export default function ForgotPassword() {
    const [email, setEmail] = useState('');
    const [error, setError] = useState('');
    const [cargando, setCargando] = useState(false);
    const navigate = useNavigate();

    const continuar = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setError('');

        const correo = email.trim();

        if (!correo || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
            setError('Ingresa un correo electrónico válido.');
            return;
        }

        setCargando(true);

        try {
            await solicitarCodigoRecuperacion(correo);

            sessionStorage.setItem('axume_recovery_email', correo);
            sessionStorage.removeItem('axume_recovery_token');

            navigate('/verify-recovery-code');
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'No se pudo solicitar el código.'
            );
        } finally {
            setCargando(false);
        }
    };

    return (
        <main className="ax-recovery-page">
            <section className="ax-recovery-layout">
                <aside className="ax-recovery-intro">
                    <span className="ax-recovery-eyebrow">
                        TE ACOMPAÑAMOS
                    </span>

                    <h1>Recupera el acceso a <em>tu cuenta.</em></h1>

                    <p>
                        No te preocupes. Te guiaremos paso a paso
                        para que puedas volver a disfrutar de tu
                        experiencia en Lácteos Axúme.
                    </p>

                    <div className="ax-recovery-note">
                        <span>✦</span>
                        <p>
                            <strong>Tu cuenta, siempre contigo.</strong>
                            <small>
                                Necesitarás acceso al correo electrónico
                                que registraste.
                            </small>
                        </p>
                    </div>
                </aside>

                <section className="ax-recovery-card">
                    <div className="ax-recovery-icon">✉</div>

                    <span className="ax-recovery-kicker">
                        PASO 1 DE 3
                    </span>

                    <h2>¿Olvidaste tu contraseña?</h2>

                    <p className="ax-recovery-description">
                        Escribe el correo electrónico asociado a tu cuenta.
                        Te enviaremos un código de verificación.
                    </p>

                    <form
                        className="ax-recovery-form"
                        onSubmit={continuar}
                    >
                        <label htmlFor="recovery-email">
                            Correo electrónico
                        </label>

                        <input
                            id="recovery-email"
                            type="email"
                            placeholder="correo@ejemplo.com"
                            autoComplete="email"
                            value={email}
                            onChange={(event) => setEmail(event.target.value)}
                            required
                        />

                        {error && <p role="alert">{error}</p>}

                        <button type="submit" disabled={cargando}>
                            {cargando ? 'ENVIANDO CÓDIGO...' : 'CONTINUAR'}
                            <span>→</span>
                        </button>
                    </form>

                    <p className="ax-recovery-footnote">
                        ¿Recordaste tu contraseña?{' '}
                        <Link to="/login">Inicia sesión</Link>
                    </p>
                </section>
            </section>
        </main>
    );
}