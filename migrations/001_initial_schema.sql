-- Migración 001: Esquema inicial de usuarios y ventas para Delulu Cookies

CREATE TABLE IF NOT EXISTS usuarios (
  id TEXT PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  display_name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'staff',
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS ventas (
  id TEXT PRIMARY KEY,
  uuid TEXT NOT NULL,
  timestamp TEXT NOT NULL,
  fecha TEXT NOT NULL,
  hora TEXT NOT NULL,
  fecha_hora_exacta TEXT NOT NULL,
  monto_usd REAL NOT NULL,
  tasa_bcv REAL NOT NULL,
  monto_bs REAL NOT NULL,
  pago_en_dolares INTEGER NOT NULL DEFAULT 0,
  tipo_dolares TEXT,
  ultimos_4_digitos TEXT,
  nota TEXT,
  usuario_id TEXT,
  usuario_nombre TEXT
);

CREATE INDEX IF NOT EXISTS idx_ventas_timestamp ON ventas(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_ventas_fecha ON ventas(fecha);
