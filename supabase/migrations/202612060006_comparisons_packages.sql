-- Optional package starting points. The owner must supply and approve every inclusion and price.
insert into public.bridal_packages(id,name_en,name_hi,pricing_type,is_active,sort_order) values
 ('bf441a10-ef7a-4552-872a-e69440000001','Classic Bridal','क्लासिक ब्राइडल','quote',false,1),
 ('bf441a10-ef7a-4552-872a-e69440000002','Signature HD Bridal','सिग्नेचर एचडी ब्राइडल','quote',false,2),
 ('bf441a10-ef7a-4552-872a-e69440000003','Royal Airbrush Bridal','रॉयल एयरब्रश ब्राइडल','quote',false,3),
 ('bf441a10-ef7a-4552-872a-e69440000004','Complete Wedding Experience','संपूर्ण वेडिंग अनुभव','quote',false,4)
on conflict(id) do nothing;
