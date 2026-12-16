-- Guarda a ordem das tabelas de preço no arquivo (o motor recebe a lista nessa ordem).
alter table tabelas add column ordem int not null default 0;
