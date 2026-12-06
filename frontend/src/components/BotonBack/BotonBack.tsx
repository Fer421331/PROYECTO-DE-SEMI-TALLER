import { useNavigate } from "react-router-dom";
import "./BotonBack.css";

interface BotonBackProps {
    texto?: string;
    ruta?: string;
}

export default function BotonBack({
    texto = "Regresar",
    ruta
}: BotonBackProps) {

    const navigate = useNavigate();

    const handleRegresar = () => {
        if (ruta) {
            navigate(ruta);
        } else {
            navigate(-1);
        }
    };

    return (
        <button
            type="button"
            className="boton-back"
            onClick={handleRegresar}
        >
            {texto}
        </button>
    );
}