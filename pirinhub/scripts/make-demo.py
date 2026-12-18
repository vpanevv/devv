import re
seed=open('supabase/migrations/20261218201423_taxonomy.sql').read()
cities=re.findall("into locations values\\('([^']+)",seed)
names="Juniper Home,Oak & Key,Clear Brook,Twin Peaks Electric,Willow Paws,Little Tails,Smile Studio,Dental Fern,Alpine Motors,Tread Works,Valley Shuttle,Blue Pine Rides,Sage Spa,Quiet Moss,Peak Gym,Morning Flow,Cedar Ledger,Mountain Counsel,First Tracks,Summit Gear,North Pixel,Studio Dawn,Little Pines,Study Grove,Fresh Fold,White Linen,Green Valley,Wild Roots,Linen & Light,Ridge Repairs,Paws & Pines,Snowdrop Transfer".split(',')
keys='cleaning property-management plumbers electricians veterinarians pet-grooming dentists dentists car-repair car-repair airport-transfers taxis massage massage gyms gyms accountants lawyers ski-instructors ski-instructors website-development website-development babysitters babysitters laundry laundry landscaping landscaping cleaning plumbers veterinarians airport-transfers'.split()
f=open('scripts/demo.sql','w')
print('set search_path=hub,public,extensions;',file=f)
for i,(n,k) in enumerate(zip(names,keys)):
 parent=re.search("categories values\\('"+k+"'.*,'(.*?)'\\);",seed)[1].split("'")[-1]
 en,bg=[re.search("translations values\\('"+k+"','"+l+"','([^']+)",seed)[1] for l in ['en','bg']]
 city=cities[([0,1,1,4,1,3,0,1][i] if i<8 else i%7)]
 id='00000000-0000-4000-8000-%012d'%(i+1)
 img=[1,0,2,2,3,17,4,4,5,5,6,6,7,7,8,8,9,9,10,10,11,11,12,12,13,13,14,14,1,2,3,6][i]
 print(f"""insert into businesses(id,slug,name,status,primary_location_id,cover_image_url,demo,published_at,keywords) values('{id}','{n.lower().replace(' & ','-').replace(' ','-')}','{n}','published','{city}','/s{img}.webp',true,now()-interval '{i} hours','');
insert into business_translations values('{id}','en','{en} for local residents and visitors. {["A small team offering flexible weekday appointments.","Plan a visit ahead of time or ask about seasonal schedules.","Available for one-off requests and regular appointments."][i%3]}'),('{id}','bg','{bg} за местни жители и гости на региона. {["Малък екип с гъвкав график през седмицата.","Планирайте посещение или попитайте за сезонния график.","За еднократни посещения или редовни ангажименти."][i%3]}');""",file=f)
 for key,arr in dict(categories=[k],images=[f'/s{img}.webp'],languages=['BG','EN'] if i%4!=3 else ['BG'],service_areas=set([city,cities[i%7],'banya','pirin-golf','bansko'] if k in ['plumbers','cleaning','airport-transfers'] else [city]),attributes=[['weekend','onsite'],['invoice'],['card','onsite'],[]][i%4],opening_hours=[str(d)+':09:00-18:00' for d in range(1,8 if not i%4 else 6)] if i%3 else []).items():
  for p,v in enumerate(sorted(arr)):print(f"insert into business_{key} values('{id}','{v}',{p});",file=f)
 if i in [1,4,10]:print(f"insert into featured_placements(business_id,display_priority) values('{id}',{i});",file=f)
