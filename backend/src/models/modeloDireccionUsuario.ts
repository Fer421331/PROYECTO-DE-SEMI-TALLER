import { DataTypes, Model } from "sequelize";
import { DB_LACTAXUME } from "../config/db.js";

class DireccionUsuario extends Model {
  declare direccion_id: number;
  declare direccion_texto: string | null;
  declare usercod: number;
  declare direccion_alias: string;
  declare direccion_receptor: string | null;
  declare direccion_telefono: string | null;
  declare direccion_departamento: string | null;
  declare direccion_ciudad: string | null;
  declare id_ruta: number | null;
  declare direccion_detalle: string;
  declare direccion_referencia: string | null;
  declare direccion_predeterminada: boolean;
  declare direccion_estado: string;
  declare direccion_fecha_creacion: Date;
  declare direccion_fecha_actualizacion: Date;
}

DireccionUsuario.init(
  {
    direccion_id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
      allowNull: false,
    },
    direccion_texto: {
      type: DataTypes.STRING(250),
      allowNull: true,
    },
    usercod: {
      type: DataTypes.BIGINT,
      allowNull: false,
    },
    direccion_alias: {
      type: DataTypes.STRING(50),
      allowNull: false,
    },
    direccion_receptor: {
      type: DataTypes.STRING(150),
      allowNull: true,
    },
    direccion_telefono: {
      type: DataTypes.STRING(20),
      allowNull: true,
    },
    direccion_departamento: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    direccion_ciudad: {
      type: DataTypes.STRING(100),
      allowNull: true,
    },
    id_ruta: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    direccion_detalle: {
      type: DataTypes.TEXT,
      allowNull: false,
    },
    direccion_referencia: {
      type: DataTypes.TEXT,
      allowNull: true,
    },
    direccion_predeterminada: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    },
    direccion_estado: {
      type: DataTypes.CHAR(3),
      allowNull: false,
      defaultValue: "ACT",
    },
    direccion_fecha_creacion: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
    direccion_fecha_actualizacion: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    sequelize: DB_LACTAXUME,
    tableName: "direcciones_usuario",
    modelName: "DireccionUsuario",
    timestamps: false,
  },
);

export default DireccionUsuario;