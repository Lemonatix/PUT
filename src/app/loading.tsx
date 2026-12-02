// Ladeanzeige beim Seitenwechsel. Erscheint erst nach kurzer Verzögerung (CSS),
// damit sie bei schnellen Wechseln gar nicht aufblitzt.
export default function Loading() {
  return (
    <div className="put-loading flex justify-center py-24" role="status" aria-label="Lädt">
      <span className="size-6 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
    </div>
  );
}
