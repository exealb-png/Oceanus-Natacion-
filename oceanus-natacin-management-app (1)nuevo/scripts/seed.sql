-- Datos de ejemplo para Oceanus Natación.
-- Solo se ejecuta cuando la tabla de alumnos está vacía.

INSERT INTO students (
  full_name, guardian_name, phone, level, plan_type, days_per_week,
  schedule_days, monthly_fee, per_class_fee, payment_status, due_date, notes, active
) VALUES
  ('Ana Sofía Ramírez', 'Mariana Ramírez', '55 1234 5678', 'Intermedio', 'weekly', 3,
   '[1,3,5]'::jsonb, 1200, 0, 'paid',
   (date_trunc('month', CURRENT_DATE) + interval '1 month 4 days')::date,
   'Entra a las 17:00. Paga la primera semana de cada mes.', true),

  ('Mateo Herrera', 'Jorge Herrera', '55 2345 6789', 'Principiante', 'weekly', 2,
   '[2,4]'::jsonb, 900, 0, 'pending',
   CURRENT_DATE + 6,
   'Le cobra su papá los viernes.', true),

  ('Valentina Cruz', 'Paola Cruz', '55 3456 7890', 'Competitivo', 'weekly', 5,
   '[1,2,3,4,5]'::jsonb, 1800, 0, 'paid',
   (date_trunc('month', CURRENT_DATE) + interval '1 month 4 days')::date,
   'Equipo de competencia, entrena de lunes a viernes.', true),

  ('Santiago López', 'Diego López', '55 4567 8901', 'Principiante', 'per_class', NULL,
   '[2,4]'::jsonb, 0, 150, 'owing',
   CURRENT_DATE - 9,
   'Paga por clase, viene cuando puede.', true),

  ('Regina Flores', 'Karla Flores', '55 5678 9012', 'Intermedio', 'weekly', 4,
   '[1,2,4,5]'::jsonb, 1500, 0, 'paid',
   CURRENT_DATE + 12,
   NULL, true),

  ('Emiliano Vargas', 'Raúl Vargas', '55 6789 0123', 'Avanzado', 'weekly', 6,
   '[1,2,3,4,5,6]'::jsonb, 2000, 0, 'owing',
   CURRENT_DATE - 3,
   'Debe la mensualidad anterior.', true),

  ('Camila Ortiz', 'Lucía Ortiz', '55 7890 1234', 'Principiante', 'per_class', NULL,
   '[6]'::jsonb, 0, 180, 'pending',
   CURRENT_DATE + 2,
   'Solo viene los sábados por la mañana.', true),

  ('Diego Salas', NULL, '55 8901 2345', 'Intermedio', 'weekly', 3,
   '[2,3,4]'::jsonb, 1100, 0, 'pending',
   CURRENT_DATE + 20,
   'Se cambió de horario, por ahora inactivo.', false);

-- Asistencia de hoy
INSERT INTO attendance (student_id, date, status)
SELECT s.id, CURRENT_DATE, v.status
FROM (VALUES
  ('Ana Sofía Ramírez', 'present'),
  ('Mateo Herrera', 'present'),
  ('Valentina Cruz', 'late'),
  ('Regina Flores', 'absent'),
  ('Emiliano Vargas', 'justified')
) AS v(name, status)
JOIN students s ON s.full_name = v.name
ON CONFLICT (student_id, date) DO NOTHING;

-- Asistencia de hace dos días
INSERT INTO attendance (student_id, date, status)
SELECT s.id, CURRENT_DATE - 2, v.status
FROM (VALUES
  ('Ana Sofía Ramírez', 'present'),
  ('Valentina Cruz', 'present'),
  ('Emiliano Vargas', 'present'),
  ('Santiago López', 'late')
) AS v(name, status)
JOIN students s ON s.full_name = v.name
ON CONFLICT (student_id, date) DO NOTHING;

-- Pagos del mes en curso
INSERT INTO payments (student_id, amount, paid_at, method, note)
SELECT s.id, v.amount, v.paid_at, v.method, v.note
FROM (VALUES
  ('Ana Sofía Ramírez', 1200, GREATEST(date_trunc('month', CURRENT_DATE)::date, CURRENT_DATE - 3), 'Efectivo', 'Mensualidad'),
  ('Valentina Cruz', 1800, GREATEST(date_trunc('month', CURRENT_DATE)::date, CURRENT_DATE - 5), 'Transferencia', 'Mensualidad'),
  ('Regina Flores', 1500, GREATEST(date_trunc('month', CURRENT_DATE)::date, CURRENT_DATE - 2), 'Efectivo', 'Mensualidad'),
  ('Santiago López', 150, GREATEST(date_trunc('month', CURRENT_DATE)::date, CURRENT_DATE - 1), 'Efectivo', 'Clase suelta')
) AS v(name, amount, paid_at, method, note)
JOIN students s ON s.full_name = v.name;

-- Un pago del mes pasado para ver historial
INSERT INTO payments (student_id, amount, paid_at, method, note)
SELECT s.id, 1200, (date_trunc('month', CURRENT_DATE) - interval '1 month 20 days')::date, 'Efectivo', 'Mensualidad mes pasado'
FROM students s
WHERE s.full_name = 'Ana Sofía Ramírez';
