-- Run once in the Supabase SQL editor, after RUN_THIS_ONCE.sql. Safe to run again.
-- Dhaka city only. Numbers collected from the web on 2026-12-29. None phone-checked, so checked_on stays empty.
insert into blood_banks (name, area, address, phone, source_url, visible)
select v.*, true from (values
 ('Red Crescent Blood Hotline (9 AM - 5 PM)','Mohammadpur','7/5 Aurangzeb Road, Mohammadpur','01811458524','https://bdrcs.org/donate-blood/'),
 ('Badhan Central Office','Shahbagh','TSC ground floor, University of Dhaka','01534982674','https://www.badhan.org/page/tips'),
 ('Evercare Hospital Transfusion Medicine','Bashundhara','Plot 81, Block E, Bashundhara R/A','01713041277','https://www.evercarebd.com/en/dhaka/specialities/transfusion-medicine'),
 ('Square Hospital (main hotline, ask for blood bank)','Panthapath','18/F Bir Uttam Qazi Nuruzzaman Sarak, West Panthapath','10616','https://bestinmeds.com/blood-bank-list-of-bangladesh/'),
 ('Shaheed Suhrawardy Medical College Hospital Blood Bank','Sher-e-Bangla Nagar','Mirpur Road','0255026725','https://bestinmeds.com/blood-bank-list-of-bangladesh/'),
 ('Sandhani, Dhaka Medical College Unit','Bakshibazar','Dhaka Medical College Hospital','01819284878','https://www.zooinfotech.com/emergency-dhaka-blood-bank-numbers/'),
 ('Sandhani, Bangladesh Medical College Unit','Dhanmondi','Road 14/A, Dhanmondi','01842400002','https://www.nagorikseba.com/sandhani-blood-bank-bangladesh'),
 ('Police Blood Bank','Rajarbagh','Central Police Hospital, Rajarbag','01713398386','https://pedimedicine.com/mobile-no-address-list-blood-donor-bank-dhaka/'),
 ('Thalassemia Foundation Hospital','Shantinagar','30 Chamelibagh, 1st Lane','01755587479','https://www.bdtradeinfo.com/527/blood-bank/city/dhaka/a'),
 ('Alif Blood Bank & Transfusion Center','Panthapath','44/11 West Panthapath','01712392923','https://www.doctorsinfo.org/blood-bank/'),
 ('Oriental Blood Bank','Dhanmondi','Green Center, 2B/30 Green Road','01812700053','https://www.doctorsinfo.org/blood-bank/'),
 ('New Bangladesh Pathology & Blood Bank','Dhanmondi','House 69, Road 9/A, Dhanmondi','01715546807','https://www.doctorsinfo.org/blood-bank/'),
 ('Maliha Blood Bank','Mohammadpur','2/13 Humayun Road, Mohammadpur','01736989326','https://pulseservicesbd.com/health-directory/4?lang=english'),
 ('Bangladesh Blood Bank & Transfusion Center','Mohammadpur','22/12 Mirpur Road (1st floor)','01776291633','https://www.bdtradeinfo.com/527/blood-bank/city/dhaka/a'),
 ('Famous Blood Bank Centre','Mohammadpur','1/9 Humayun Road, College Gate','01723363644','https://blog.deshshop.com/bd-blood-bank-phone-no-and-address/')
) v(name, area, address, phone, source_url)
where not exists (select 1 from blood_banks b where b.phone = v.phone);

-- Removes the outside-Dhaka numbers if the earlier version of this file was already run.
delete from blood_banks where checked_on is null and phone in ('01815850533','01718802794','01723595972','01611300900','01850124225','01556333821','01941989198','01770807108');
