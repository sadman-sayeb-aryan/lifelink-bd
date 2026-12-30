-- TEMPORARY: lets donors in Madaripur save an exact location. Run after 021.
alter table donor_pins drop constraint if exists donor_pins_lat_check, drop constraint if exists donor_pins_lng_check,
  drop constraint if exists donor_pins_area;
alter table donor_pins add constraint donor_pins_area check (
  (lat between 23.5 and 24.1 and lng between 90 and 90.7) or (lat between 23.0 and 23.5 and lng between 89.93 and 90.37));
