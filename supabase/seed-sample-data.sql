-- ---------------------------------------------------------------------------
-- Floor Plan Management System — sample data
--
-- Run AFTER schema.sql in the Supabase SQL Editor.
-- Inserts 2 projects, 5 floors, 14 rooms (with floor-plan layout coords),
-- 14 furniture rows and 11 equipment rows.
--
-- Fixed UUIDs are used so the script is idempotent-ish: re-running it will
-- fail on the primary keys — if you want a clean slate, re-run schema.sql
-- first (it drops all tables).
-- ---------------------------------------------------------------------------

-- Projects -----------------------------------------------------------------

insert into projects (id, project_name, building_name, location, description, status)
values
  ('11111111-1111-4111-8111-111111111101',
   'Riverside Office Complex', 'Riverside Tower A', '12 Harbor St, Metro City',
   'Four-storey mixed-use office building with a public lobby and rooftop terrace.',
   'In Progress'),
  ('11111111-1111-4111-8111-111111111102',
   'Maple Residence', 'Maple House', '88 Garden Ave, Lakeside',
   'Two-storey family home renovation with an open-plan ground floor.',
   'Planning');

-- Floors -------------------------------------------------------------------

insert into floors (id, project_id, floor_name, floor_number, floor_description, total_area)
values
  ('22222222-2222-4222-8222-222222222201', '11111111-1111-4111-8111-111111111101',
   'Ground Floor', 1, 'Lobby, reception and open workspace', 420.00),
  ('22222222-2222-4222-8222-222222222202', '11111111-1111-4111-8111-111111111101',
   'Second Floor', 2, 'Meeting rooms and private offices', 410.00),
  ('22222222-2222-4222-8222-222222222203', '11111111-1111-4111-8111-111111111101',
   'Third Floor', 3, 'Executive offices and server room', 405.00),
  ('22222222-2222-4222-8222-222222222204', '11111111-1111-4111-8111-111111111102',
   'Ground Floor', 1, 'Open-plan living, kitchen and dining', 168.00),
  ('22222222-2222-4222-8222-222222222205', '11111111-1111-4111-8111-111111111102',
   'First Floor', 2, 'Bedrooms and bathrooms', 152.00);

-- Rooms (with layout rectangles in metres) ---------------------------------

insert into rooms (id, floor_id, room_name, room_type, room_area, length, width,
                   description, layout_x, layout_y, layout_width, layout_height)
values
  -- Riverside — Ground Floor
  ('33333333-3333-4333-8333-333333333301', '22222222-2222-4222-8222-222222222201',
   'Reception', 'Reception', 36.00, 9.00, 4.00, 'Visitor welcome desk', 0.3, 0.3, 9.0, 4.0),
  ('33333333-3333-4333-8333-333333333302', '22222222-2222-4222-8222-222222222201',
   'Open Workspace', 'Office', 96.00, 12.00, 8.00, 'Hot-desking area for 24 people', 9.8, 0.3, 12.0, 8.0),
  ('33333333-3333-4333-8333-333333333303', '22222222-2222-4222-8222-222222222201',
   'Kitchen', 'Kitchen', 24.00, 6.00, 4.00, 'Staff kitchenette', 0.3, 5.0, 6.0, 4.0),
  ('33333333-3333-4333-8333-333333333304', '22222222-2222-4222-8222-222222222201',
   'Hallway', 'Hallway', 18.00, 9.00, 2.00, 'Main circulation', 0.3, 9.7, 9.0, 2.0),
  -- Riverside — Second Floor
  ('33333333-3333-4333-8333-333333333305', '22222222-2222-4222-8222-222222222202',
   'Boardroom', 'Meeting Room', 42.00, 7.00, 6.00, 'Seats 14, wall display', 0.3, 0.3, 7.0, 6.0),
  ('33333333-3333-4333-8333-333333333306', '22222222-2222-4222-8222-222222222202',
   'Huddle Room', 'Meeting Room', 12.00, 4.00, 3.00, 'Four-person brainstorm room', 8.0, 0.3, 4.0, 3.0),
  ('33333333-3333-4333-8333-333333333307', '22222222-2222-4222-8222-222222222202',
   'Private Office', 'Office', 20.00, 5.00, 4.00, 'Manager office', 8.0, 4.0, 5.0, 4.0),
  ('33333333-3333-4333-8333-333333333308', '22222222-2222-4222-8222-222222222202',
   'Break Area', 'Storage', 16.00, 4.00, 4.00, 'Coffee and lounge corner', 0.3, 7.0, 4.0, 4.0),
  -- Riverside — Third Floor
  ('33333333-3333-4333-8333-333333333309', '22222222-2222-4222-8222-222222222203',
   'Executive Office', 'Office', 25.00, 5.00, 5.00, 'CEO corner office', 0.3, 0.3, 5.0, 5.0),
  ('33333333-3333-4333-8333-333333333310', '22222222-2222-4222-8222-222222222203',
   'Server Room', 'Server Room', 12.00, 4.00, 3.00, 'Rack room, raised floor', 6.0, 0.3, 4.0, 3.0),
  ('33333333-3333-4333-8333-333333333311', '22222222-2222-4222-8222-222222222203',
   'Restroom', 'Bathroom', 9.00, 3.00, 3.00, 'Accessible restroom', 0.3, 6.0, 3.0, 3.0),
  -- Maple Residence — Ground Floor
  ('33333333-3333-4333-8333-333333333312', '22222222-2222-4222-8222-222222222204',
   'Living Room', 'Living Room', 42.00, 7.00, 6.00, 'Open-plan family lounge', 0.3, 0.3, 7.0, 6.0),
  ('33333333-3333-4333-8333-333333333313', '22222222-2222-4222-8222-222222222204',
   'Kitchen', 'Kitchen', 24.00, 6.00, 4.00, 'Island kitchen', 8.0, 0.3, 6.0, 4.0),
  ('33333333-3333-4333-8333-333333333314', '22222222-2222-4222-8222-222222222204',
   'Dining Room', 'Dining Room', 20.00, 5.00, 4.00, 'Seats eight', 8.0, 5.0, 5.0, 4.0),
  -- Maple Residence — First Floor
  ('33333333-3333-4333-8333-333333333315', '22222222-2222-4222-8222-222222222205',
   'Master Bedroom', 'Bedroom', 30.00, 6.00, 5.00, 'With ensuite', 0.3, 0.3, 6.0, 5.0),
  ('33333333-3333-4333-8333-333333333316', '22222222-2222-4222-8222-222222222205',
   'Bedroom 2', 'Bedroom', 18.00, 4.50, 4.00, 'Child bedroom', 7.0, 0.3, 4.5, 4.0),
  ('33333333-3333-4333-8333-333333333317', '22222222-2222-4222-8222-222222222205',
   'Family Bathroom', 'Bathroom', 12.00, 4.00, 3.00, 'Bathtub and double sink', 0.3, 6.0, 4.0, 3.0);

-- Furniture ----------------------------------------------------------------

insert into furniture (id, room_id, furniture_name, furniture_type, quantity, description)
values
  ('44444444-4444-4444-8444-444444444401', '33333333-3333-4333-8333-333333333301',
   'Reception Desk', 'Table', 1, 'Curved oak counter'),
  ('44444444-4444-4444-8444-444444444402', '33333333-3333-4333-8333-333333333301',
   'Waiting Sofa', 'Seating', 2, 'Two-seater, grey fabric'),
  ('44444444-4444-4444-8444-444444444403', '33333333-3333-4333-8333-333333333302',
   'Sit-Stand Desk', 'Table', 24, 'Electric height-adjustable'),
  ('44444444-4444-4444-8444-444444444404', '33333333-3333-4333-8333-333333333302',
   'Ergonomic Chair', 'Seating', 24, 'Mesh back, adjustable lumbar'),
  ('44444444-4444-4444-8444-444444444405', '33333333-3333-4333-8333-333333333303',
   'Coffee Machine', 'Appliance', 1, 'Bean-to-cup, dual boiler'),
  ('44444444-4444-4444-8444-444444444406', '33333333-3333-4333-8333-333333333305',
   'Conference Table', 'Table', 1, 'Seats 14, walnut veneer'),
  ('44444444-4444-4444-8444-444444444407', '33333333-3333-4333-8333-333333333305',
   'Boardroom Chair', 'Seating', 14, 'Leather, swivel'),
  ('44444444-4444-4444-8444-444444444408', '33333333-3333-4333-8333-333333333307',
   'Writing Desk', 'Table', 1, '1.6 m veneer desk'),
  ('44444444-4444-4444-8444-444444444409', '33333333-3333-4333-8333-333333333309',
   'Executive Desk', 'Table', 1, '2.0 m solid wood'),
  ('44444444-4444-4444-8444-444444444410', '33333333-3333-4333-8333-333333333312',
   'L-shaped Sofa', 'Seating', 1, 'Five-seater, charcoal'),
  ('44444444-4444-4444-8444-444444444411', '33333333-3333-4333-8333-333333333312',
   'TV Console', 'Storage', 1, '1.8 m low unit'),
  ('44444444-4444-4444-8444-444444444412', '33333333-3333-4333-8333-333333333314',
   'Dining Table', 'Table', 1, 'Seats eight, extendable'),
  ('44444444-4444-4444-8444-444444444413', '33333333-3333-4333-8333-333333333315',
   'King Bed', 'Bed', 1, '1.8 m with mattress'),
  ('44444444-4444-4444-8444-444444444414', '33333333-3333-4333-8333-333333333316',
   'Single Bed', 'Bed', 1, '1.0 m children bed'),
  ('44444444-4444-4444-8444-444444444415', '33333333-3333-4333-8333-333333333310',
   'Server Rack', 'Storage', 2, '42U cabinet');

-- Equipment ----------------------------------------------------------------

insert into equipment (id, room_id, equipment_name, equipment_type, quantity, condition, description)
values
  ('55555555-5555-4555-8555-555555555501', '33333333-3333-4333-8333-333333333301',
   'Access Terminal', 'Security', 1, 'New', 'Badge reader at reception'),
  ('55555555-5555-4555-8555-555555555502', '33333333-3333-4333-8333-333333333302',
   'Air Conditioner', 'Climate', 3, 'Good', 'Split-type inverter, 1.5 HP'),
  ('55555555-5555-4555-8555-555555555503', '33333333-3333-4333-8333-333333333303',
   'Refrigerator', 'Appliance', 1, 'Good', '400 L two-door'),
  ('55555555-5555-4555-8555-555555555504', '33333333-3333-4333-8333-333333333305',
   'Wall Display', 'Electronics', 1, 'New', '85-inch 4K display'),
  ('55555555-5555-4555-8555-555555555505', '33333333-3333-4333-8333-333333333305',
   'Video Conference Bar', 'IT', 1, 'New', 'Camera + microphone bar'),
  ('55555555-5555-4555-8555-555555555506', '33333333-3333-4333-8333-333333333310',
   'Rack Server', 'IT', 2, 'Good', '2U dual-socket server'),
  ('55555555-5555-4555-8555-555555555507', '33333333-3333-4333-8333-333333333310',
   'UPS 3kVA', 'Safety', 1, 'Good', 'Online double-conversion'),
  ('55555555-5555-4555-8555-555555555508', '33333333-3333-4333-8333-333333333313',
   'Range Cooker', 'Appliance', 1, 'New', 'Induction, 90 cm'),
  ('55555555-5555-4555-8555-555555555509', '33333333-3333-4333-8333-333333333313',
   'Dishwasher', 'Appliance', 1, 'Good', '14-place setting'),
  ('55555555-5555-4555-8555-555555555510', '33333333-3333-4333-8333-333333333317',
   'Water Heater', 'Appliance', 1, 'Fair', '50 L storage'),
  ('55555555-5555-4555-8555-555555555511', '33333333-3333-4333-8333-333333333312',
   'Air Conditioner', 'Climate', 2, 'Good', 'Split-type inverter, 2 HP');
