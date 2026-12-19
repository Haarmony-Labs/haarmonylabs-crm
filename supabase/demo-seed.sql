-- Invented people and numbers for demo mode and screenshots. Never run this on the real database.
insert into ads (name) values ('A Website, English'), ('B CRM, Hinglish');
insert into ad_spend (ad_id, day, amount)
  select a.id, (now() at time zone 'Asia/Kolkata')::date - g, case when a.name like 'A%' then 140 + (g*7)%25 else 95 + (g*11)%30 end
  from ads a, generate_series(1,9) g;
insert into leads (name,phone,business,city,need,budget,source,ad_id,stage,owner,value,next_follow_up,follow_up_note,received_at,contacted_at,message,consent_text)
select v.name, v.phone, v.business, v.city, v.need, v.budget, v.source, (select id from ads where name like v.ad||'%' and v.ad<>''), v.stage, v.owner, v.value,
  (now() at time zone 'Asia/Kolkata')::date + v.f, v.note, now() - v.age::interval, case when v.stage='New' then null else now() - v.age::interval + interval '12 minutes' end, v.msg, 'Demo data'
from (values
 ('Riya Solanki','+910000000001','Dental clinic','Vadodara','A new website','₹15,000 to ₹40,000','Website','','New','',null::numeric,null::int,'','9 minutes','We only have an Instagram page.'),
 ('Imran Shaikh','+910000000002','Tile showroom','Indore','New website','10,000-25,000','Meta form','A','New','',null,null,'','2 hours','When do you want to start?: This month'),
 ('Kavita Nair','+910000000003','Interior design studio','Kochi','A CRM','35,000-60,000','Meta form','B','Contacted','Mrunal',null,0,'Call after 5 pm','1 day','Tracks leads today in: WhatsApp only'),
 ('Deepak Yadav','+910000000004','Coaching class','Kota','A redesign of my website','₹15,000 to ₹40,000','Website','','Contacted','Haarshil',null,2,'Send two sample sites','2 days',''),
 ('Farida Contractor','+910000000005','Bakery','Surat','New website','10,000-25,000','Meta form','A','Qualified','Haarshil',19999,-1,'Ask about photos','3 days',''),
 ('Suresh Patil','+910000000006','Solar installer','Nashik','A CRM','Above 60,000','Meta form','B','Call booked','Mrunal',49999,0,'Demo call, 7 pm','4 days','Tracks leads today in: Excel / Google Sheets'),
 ('Meher Batra','+910000000007','Yoga studio','Jaipur','A new website','Under ₹15,000','Referral','','Proposal sent','Haarshil',9999,1,'Check if they read the quote','6 days',''),
 ('Anand Iyer','+910000000008','Physiotherapy clinic','Chennai','New website','25,000-50,000','Meta form','A','Won','Haarshil',19999,null,'','9 days',''),
 ('Lokesh Jain','+910000000009','Mobile shop','Udaipur','New website','Under 10,000','Meta form','A','Lost','Mrunal',null,null,'','8 days','')
) as v(name,phone,business,city,need,budget,source,ad,stage,owner,value,f,note,age,msg);
update leads set closed_at=now() where stage in ('Won','Lost');
insert into activities (lead_id,at,kind,body) select id, received_at, 'created', case source when 'Meta form' then 'Imported from a Meta leads file' when 'Website' then 'Came in from the website form' else 'Added by hand' end from leads;
insert into activities (lead_id,at,by,kind,body)
  select l.id, l.received_at + (s.n||' hours')::interval/4, l.owner, 'stage', s.st from leads l
  join (values (1,'Contacted'),(2,'Qualified'),(3,'Call booked'),(4,'Proposal sent'),(5,'Won')) s(n,st)
  on s.n <= array_position(array['Contacted','Qualified','Call booked','Proposal sent','Won'], l.stage);
insert into activities (lead_id,at,by,kind,body) select id, received_at + interval '1 hour', owner, 'stage', x from leads, unnest(array['Contacted','Lost']) x where stage='Lost';
insert into activities (lead_id,by,kind,body) select id, 'Mrunal', 'note', 'Four salespeople, all sharing one Excel file. Wants site visit reminders.' from leads where name='Suresh Patil';
insert into projects (lead_id,name,client,type,stage,price,due,owner)
  select id,'Clinic website',name,'Website','Building',19999,(now() at time zone 'Asia/Kolkata')::date+4,'Haarshil' from leads where name='Anand Iyer';
insert into payments (project_id,label,amount,due_on,paid_on,method) select id,'Advance 50%',10000,null,(now() at time zone 'Asia/Kolkata')::date-3,'UPI' from projects;
insert into payments (project_id,label,amount,due_on) select id,'Before going live 50%',9999,(now() at time zone 'Asia/Kolkata')::date+4 from projects;
insert into money (day,kind,category,amount,note,paid_by) select (now() at time zone 'Asia/Kolkata')::date - v.d, v.k, v.c, v.a, v.n, v.p from (values
 (150,'in','Partner money',6000,'Starting money',''), (146,'out','Domain and hosting',812,'Domain, first year','Mrunal'), (120,'out','Design and content',1450,'Icon and photo pack','Haarshil'),
 (118,'in','Other income',3500,'Landing page for a friend',''), (88,'out','Ads',2360,'Meta top-up','Mrunal'), (84,'out','Software and tools',499,'PDF editor','Haarshil'),
 (61,'in','Other income',7800,'Website fixes',''), (55,'out','Ads',3540,'Meta top-up','Mrunal'), (31,'out','Registration and legal',900,'Stamp paper and notary','Mrunal'), (29,'out','Phone and travel',640,'Client visit, Navsari','Haarshil'),
 (6,'out','Ads',2950,'Meta top-up','Mrunal'), (4,'out','Software and tools',499,'PDF editor','Haarshil'), (1,'out','Freelancers',1200,'Gujarati translation','Mrunal')
) v(d,k,c,a,n,p);
insert into budgets values ('Ads',5000),('Software and tools',600),('Freelancers',1000),('Domain and hosting',500);
insert into files (name,folder,path,size,type,by,ready) values
 ('Logo mark, amber.png','Logos','demo/logo-mark-amber.png',28018,'image/png','Mrunal',true), ('Logo with name.png','Logos','demo/logo-lockup-amber.png',42556,'image/png','Mrunal',true),
 ('Proposal template.docx','Templates','demo/none-1',84382,'application/vnd.openxmlformats-officedocument.wordprocessingml.document','Mrunal',true),
 ('Invoice template.docx','Templates','demo/none-2',83961,'application/vnd.openxmlformats-officedocument.wordprocessingml.document','Mrunal',true),
 ('Price list.xlsx','Documents','demo/none-3',18200,'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','Haarshil',true);
insert into files (name,folder,path,size,type,by,ready,project_id) select 'Signed agreement.pdf','Client files','demo/none-4',312400,'application/pdf','Haarshil',true,id from projects;
