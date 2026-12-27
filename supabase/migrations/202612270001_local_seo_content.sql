-- Update the studio's public location from the owner-provided Maps listing.
update public.website_settings
set address_en = 'Dharmat Road, Fatehabad Chandrawatiganj, Badodia Panth, Madhya Pradesh 453551, India',
    address_hi = 'धरमत रोड, फतेहाबाद चंद्रावतीगंज, बडोदिया पंथ, मध्य प्रदेश 453551, भारत',
    maps_url = 'https://maps.app.goo.gl/UcNDk2DRjF5jFU1V6'
where id = 1
  and address_en = 'Dharmat Road, Near Hotel Sun Palace, Chandrawatiganj, Indore, Madhya Pradesh, India';
