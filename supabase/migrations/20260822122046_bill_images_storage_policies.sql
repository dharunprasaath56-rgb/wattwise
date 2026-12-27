/*
# Storage policies for bill-images bucket

1. Purpose
   The bill-images bucket stores uploaded electricity bill images per user.
   It is a private bucket (not public). Users can upload, read, and delete
   only their own bill images, scoped by the user_id folder convention.

2. Security
   - SELECT: authenticated users can list/get objects in their own folder.
   - INSERT: authenticated users can upload to their own folder.
   - UPDATE: authenticated users can update objects in their own folder.
   - DELETE: authenticated users can delete objects in their own folder.
   Folder path is `<auth.uid()>/<filename>`.
*/

DROP POLICY IF EXISTS "select_own_bill_images" ON storage.objects;
CREATE POLICY "select_own_bill_images" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'bill-images' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "insert_own_bill_images" ON storage.objects;
CREATE POLICY "insert_own_bill_images" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'bill-images' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "update_own_bill_images" ON storage.objects;
CREATE POLICY "update_own_bill_images" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'bill-images' AND (storage.foldername(name))[1] = auth.uid()::text)
  WITH CHECK (bucket_id = 'bill-images' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "delete_own_bill_images" ON storage.objects;
CREATE POLICY "delete_own_bill_images" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'bill-images' AND (storage.foldername(name))[1] = auth.uid()::text);