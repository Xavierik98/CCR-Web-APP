-- Stockage « medias » : accepte aussi les fichiers audio (prédications en MP3
-- partagées par la Communication). Appliqué le 05/12/2026.
update storage.buckets set allowed_mime_types = array['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/quicktime','video/webm','audio/mpeg','audio/mp3','audio/mp4','audio/x-m4a','audio/aac','audio/ogg','audio/wav','audio/webm'] where id = 'medias';
