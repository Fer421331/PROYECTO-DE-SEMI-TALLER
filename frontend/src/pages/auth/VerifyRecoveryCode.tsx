import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
    verificarCodigoRecuperacion,
    solicitarCodigoRecuperacion
} from '../../services/auth.service';
import './VerifyRecoveryCode.css';


export default function VerifyRecoveryCode() {
    const [digitos, setDigitos] = useState([
        '', '', '', '', '', ''
    ]);

    const [error, setError] = useState('');
    const [cargando, setCargando] = useState(false);

    const navigate = useNavigate();

    const email = sessionStorage.getItem('axume_recovery_email') ?? '';
    const codigo = digitos.join('');

    const [reenviando, setReenviando] = useState(false);
    const [mensaje, setMensaje] = useState('');

    const reenviarCodigo = async () => {
        if (!email || reenviando) return;

        setError('');
        setMensaje('');
        setReenviando(true);

        try {
            await solicitarCodigoRecuperacion(email);

            setDigitos(['', '', '', '', '', '']);

            sessionStorage.removeItem('axume_recovery_token');

            setMensaje(
                'Si el correo está registrado, recibirás un nuevo código de verificación.'
            );
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'No se pudo solicitar un nuevo código.'
            );
        } finally {
            setReenviando(false);
        }
    };

    const cambiarDigito = (index: number, value: string) => {
        const limpio = value.replace(/\D/g, '').slice(-1);

        setDigitos((actuales) =>
            actuales.map((digito, i) =>
                i === index ? limpio : digito
            )
        );

        setError('');

        if (limpio && index < 5) {
            document
                .getElementById(`recovery-digit-${index + 1}`)
                ?.focus();
        }
    };

    const pegarCodigo = (value: string) => {
        const valores = value.replace(/\D/g, '').slice(0, 6).split('');

        setDigitos(
            Array.from(
                { length: 6 },
                (_, index) => valores[index] ?? ''
            )
        );

        document
            .getElementById(
                `recovery-digit-${Math.min(valores.length, 5)}`
            )
            ?.focus();
    };

    const verificar = async (
        event: FormEvent<HTMLFormElement>
    ) => {
        event.preventDefault();
        setError('');

        if (!email) {
            setError(
                'No encontramos el correo de recuperación. Inicia el proceso nuevamente.'
            );
            return;
        }

        if (!/^\d{6}$/.test(codigo)) {
            setError('Ingresa los seis dígitos del código.');
            return;
        }

        setCargando(true);

        try {
            const respuesta = await verificarCodigoRecuperacion({
                useremail: email.trim(),
                codigo: codigo.trim(),
            });

            if (!respuesta.token) {
                throw new Error(
                    'El código fue procesado, pero el servidor no devolvió la autorización de recuperación.'
                );
            }

            sessionStorage.setItem(
                'axume_recovery_token',
                respuesta.token
            );

            navigate('/reset-password', { replace: true });

        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : 'No se pudo verificar el código.'
            );
        } finally {
            setCargando(false);
        }
    };

    return (
        <main className="ax-code-page">
            {/*
            <header className="ax-code-header">
                <Link to="/" className="ax-code-brand">
                    <span>LA</span>
                    <strong>
                        Lácteos Axúme
                        <small>Calidad que nace de lo natural</small>
                    </strong>
                </Link>

                <Link to="/login">
                    ← Volver al inicio de sesión
                </Link>
            </header>
            */}
            <section className="ax-code-layout">
                <form
                    className="ax-code-card"
                    onSubmit={verificar}
                >
                    <div className="ax-code-icon">✉</div>

                    <span className="ax-code-kicker">
                        PASO 2 DE 3
                    </span>

                    <h1>Verifica tu correo</h1>

                    <p className="ax-code-description">
                        Escribe el código de seis dígitos que
                        recibiste para continuar con la recuperación.
                    </p>

                    <div className="ax-code-email">
                        ✉ <strong>{email || 'Correo no disponible'}</strong>
                    </div>

                    <div className="ax-code-label">
                        Código de verificación
                    </div>

                    <div
                        className="ax-code-inputs"
                        onPaste={(event) => {
                            event.preventDefault();
                            pegarCodigo(
                                event.clipboardData.getData('text')
                            );
                        }}
                    >
                        {digitos.map((digito, index) => (
                            <input
                                key={index}
                                id={`recovery-digit-${index}`}
                                aria-label={`Dígito ${index + 1}`}
                                inputMode="numeric"
                                autoComplete={
                                    index === 0 ? 'one-time-code' : 'off'
                                }
                                maxLength={1}
                                value={digito}
                                onChange={(event) =>
                                    cambiarDigito(
                                        index,
                                        event.target.value
                                    )
                                }
                                onKeyDown={(event) => {
                                    if (
                                        event.key === 'Backspace' &&
                                        !digito &&
                                        index > 0
                                    ) {
                                        document
                                            .getElementById(
                                                `recovery-digit-${index - 1}`
                                            )
                                            ?.focus();
                                    }
                                }}
                            />
                        ))}
                    </div>

                    {error && <p role="alert">{error}</p>}

                    <button
                        className="ax-code-submit"
                        type="submit"
                        disabled={cargando || !email}
                    >
                        {cargando ? 'VERIFICANDO...' : 'VERIFICAR CÓDIGO'}
                        <span>→</span>
                    </button>

                    <p className="ax-code-resend">
                        ¿Necesitas otro código?{' '}
                        <button
                            type="button"
                            onClick={reenviarCodigo}
                            disabled={reenviando}
                        >
                            {reenviando
                                ? 'Enviando...'
                                : 'Solicitar nuevamente'}
                        </button>
                    </p>

                    {mensaje && (
                        <p className="ax-code-success" role="status">
                            {mensaje}
                        </p>
                    )}

                    <p className="ax-code-hint">
                        Revisa también la carpeta de correo no deseado.
                        El código tiene una vigencia de 10 minutos.
                    </p>
                </form>
            </section>
            {/*
            <footer className="ax-code-footer">
                © 2026 Lácteos Axúme · Hecho con tradición.
            </footer>
            */}
        </main>
    );
}
