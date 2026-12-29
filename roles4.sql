-- Anbardar: məhsul əlavə etsin, dəyişsin, silsin, şəkil yükləsin; sifarişlərə baxsın
drop policy if exists sm_prod_wh on sm_products;
create policy sm_prod_wh on sm_products for all using (sm_has_role('warehouse')) with check (sm_has_role('warehouse'));

drop policy if exists sm_order_wh on sm_orders;
create policy sm_order_wh on sm_orders for select using (sm_has_role('warehouse'));

drop policy if exists sm_storage_insert on storage.objects;
drop policy if exists sm_storage_update on storage.objects;
drop policy if exists sm_storage_delete on storage.objects;
create policy sm_storage_insert on storage.objects for insert to authenticated with check (bucket_id = 'senmark' and sm_has_role('admin','warehouse'));
create policy sm_storage_update on storage.objects for update to authenticated using (bucket_id = 'senmark' and sm_has_role('admin','warehouse'));
create policy sm_storage_delete on storage.objects for delete to authenticated using (bucket_id = 'senmark' and sm_has_role('admin','warehouse'));
