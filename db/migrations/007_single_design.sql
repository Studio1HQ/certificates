-- Studio1 uses one certificate design. Every event uses it.
update events set design_key = 'classic', template_id = null;
delete from certificate_designs where key <> 'classic';
