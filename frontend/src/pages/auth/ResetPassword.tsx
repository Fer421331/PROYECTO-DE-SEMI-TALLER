import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { actualizarPasswordRecuperacion } from '../../services/auth.service';
import './ResetPassword.css';

export default function ResetPassword() {
    const [password, setPassword] = useState('');
    const [confirmacion, setConfirmacion] = useState('');
    const [error, setError] = useState('');
    const [cargando, setCargando] = useState(false);

    const navigate = useNavigate();

    const email = sessionStorage.getItem('axume_recovery_email') ?? '';
    const token = sessionStorage.getItem('axume_recovery_token') ?? '';

    const guardar = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setError('');

        if (!email || !token) {
            setError(
                'Tu autorización de recuperación no está disponible. Inicia el proceso nuevamente.'
            );
            return;
        }

        if (
            password.length < 8 ||
            password.length > 72 ||
            !/[A-Za-z]/.test(password) ||
            !/\d/.test(password)
        ) {
            setError(
                'La contraseña debe tener entre 8 y 72 caracteres e incluir al menos una letra y un número.'
            );
            return;
        }

        if (password !== confirmacion) {
            setError('Las contraseñas no coinciden.');
            return;
        }

        setCargando(true);

        try {
            await actualizarPasswordRecuperacion({
                useremail: email,
                token,
                password,
            });

            sessionStorage.removeItem('axume_recovery_email');
            sessionStorage.removeItem('axume_recovery_token');

            navigate('/login', {
                replace: true,
                state: {
                    mensaje: 'Tu contraseña se actualizó correctamente. Ya puedes iniciar sesión.',
                },
            });

        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'No se pudo actualizar la contraseña.'
            );
        } finally {
            setCargando(false);
        }
    };

    return (
        <main className="ax-reset-page">
            <section className="ax-reset-layout">
                <aside className="ax-reset-intro">
                    <span className="ax-reset-eyebrow">
                        PASO 3 DE 3
                    </span>

                    <h1>
                        Una nueva contraseña,
                        <em> un nuevo comienzo.</em>
                    </h1>

                    <p>
                        Establece tu nueva contraseña para volver
                        a disfrutar de Lácteos Axúme.
                    </p>

                    <div className="ax-reset-tip">
                        <span>✓</span>
                        <p>
                            <strong>Consejo de seguridad</strong>
                            <small>
                                Utiliza una contraseña que puedas
                                recordar y que otras personas no
                                puedan adivinar fácilmente.
                            </small>
                        </p>
                    </div>
                </aside>

                <section className="ax-reset-card">
                    <div className="ax-reset-icon">✦</div>

                    <span className="ax-reset-kicker">
                        PASO 3 DE 3
                    </span>

                    <h2>Crear nueva contraseña</h2>

                    <p className="ax-reset-description">
                        Cuenta: {email || 'No se indicó un correo electrónico'}
                    </p>

                    <form
                        className="ax-reset-form"
                        onSubmit={guardar}
                    >
                        <label htmlFor="new-password">
                            Nueva contraseña
                        </label>

                        <input
                            id="new-password"
                            type="password"
                            placeholder="Escribe tu nueva contraseña"
                            autoComplete="new-password"
                            value={password}
                            onChange={(event) =>
                                setPassword(event.target.value)
                            }
                            required
                        />

                        <label htmlFor="confirm-password">
                            Confirmar contraseña
                        </label>

                        <input
                            id="confirm-password"
                            type="password"
                            placeholder="Repite la nueva contraseña"
                            autoComplete="new-password"
                            value={confirmacion}
                            onChange={(event) =>
                                setConfirmacion(event.target.value)
                            }
                            required
                        />

                        <div className="ax-reset-requirements">
                            <strong>
                                Recomendaciones para tu contraseña
                            </strong>
                            <span>• Al menos 8 caracteres</span>
                            <span>• Incluye letras y números</span>
                            <span>• Evita datos personales fáciles de adivinar</span>
                        </div>

                        {error && <p role="alert">{error}</p>}

                        <button
                            type="submit"
                            disabled={cargando || !email || !token}
                        >
                            {cargando ? 'ACTUALIZANDO...' : 'ACTUALIZAR CONTRASEÑA'}
                            <span>→</span>
                        </button>
                    </form>
                </section>
            </section>
        </main>
    );
}
