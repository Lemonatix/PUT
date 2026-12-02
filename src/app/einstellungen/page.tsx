import CalendarSources from "@/components/CalendarSources";
import HiddenEvents from "@/components/HiddenEvents";

export default function Einstellungen() {
  return (
    <div className="max-w-2xl space-y-8">
      <h1 className="text-2xl font-semibold">Einstellungen</h1>
      <CalendarSources />
      <HiddenEvents />
    </div>
  );
}
