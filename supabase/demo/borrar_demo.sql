-- Borra todos los datos de demostración (usuarios @demo.invalid y lo que cuelga de ellos).
delete from auth.users where email like '%@demo.invalid';
