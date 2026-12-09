import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { CalendarIcon, CalendarPlus2 } from "lucide-react";
import { SiGooglecalendar, SiApple } from "react-icons/si";
import { PiMicrosoftOutlookLogo } from "react-icons/pi";

// Utility to format dates for ICS and providers
const formatDateForLink = (date) => {
  if (!date || isNaN(date.getTime())) return "";
  return date.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
};

// Escape text for an iCalendar property value (RFC 5545 section 3.3.11).
const icsEscape = (value) =>
  String(value ?? "")
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/([,;])/g, "\\$1");

// Detect preferred calendar provider from browser/device
const detectPreferredProvider = () => {
  const ua = navigator.userAgent.toLowerCase();
  if (/iphone|ipad|macintosh/.test(ua)) return "apple";
  if (/android/.test(ua)) return "google";
  if (/windows/.test(ua) && /outlook/.test(ua)) return "outlook";
  if (/windows/.test(ua)) return "outlook";
  return "google"; // Default
};

export default function AddToCalendarDropdown({
  title,
  start,
  end,
  location,
  description,
  recurrenceRule = null, // e.g., "FREQ=WEEKLY;COUNT=10"
}) {
  title = title || "Event";
  location = location || "";
  description = description || "";
  const startObj = new Date(start);
  const endObj = new Date(end);
  const startDate = formatDateForLink(startObj);
  const endDate = formatDateForLink(endObj);

  // Provider URLs
  const googleUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(
    title
  )}&dates=${startDate}/${endDate}&details=${encodeURIComponent(
    description
  )}&location=${encodeURIComponent(location)}`;

  const outlookUrl = `https://outlook.live.com/owa/?path=/calendar/action/compose&subject=${encodeURIComponent(
    title
  )}&body=${encodeURIComponent(description)}&startdt=${isNaN(startObj.getTime()) ? "" : startObj.toISOString()}&enddt=${isNaN(endObj.getTime()) ? "" : endObj.toISOString()}&location=${encodeURIComponent(location)}`;

  const yahooUrl = `https://calendar.yahoo.com/?v=60&view=d&type=20&title=${encodeURIComponent(
    title
  )}&st=${startDate}&et=${endDate}&desc=${encodeURIComponent(
    description
  )}&in_loc=${encodeURIComponent(location)}`;

  const downloadICS = () => {
    // CRLF line endings, UID and DTSTAMP are required by RFC 5545; strict
    // clients (Outlook desktop) reject files without them.
    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//NAPS//Events//EN",
      "CALSCALE:GREGORIAN",
      "BEGIN:VEVENT",
      `UID:${startDate}-${title.replace(/[^a-z0-9]/gi, "").slice(0, 40)}@naps`,
      `DTSTAMP:${formatDateForLink(new Date())}`,
      `SUMMARY:${icsEscape(title)}`,
      `DTSTART:${startDate}`,
      `DTEND:${endDate}`,
      location && `LOCATION:${icsEscape(location)}`,
      description && `DESCRIPTION:${icsEscape(description)}`,
      recurrenceRule && `RRULE:${recurrenceRule}`,
      "END:VEVENT",
      "END:VCALENDAR",
    ].filter(Boolean);

    const blob = new Blob([lines.join("\r\n") + "\r\n"], {
      type: "text/calendar;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${title.replace(/[^\w-]+/g, "_")}.ics`;
    // Firefox needs the link in the document; revoking right away can cancel
    // the download in Safari.
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  // Provider order preference
  const sortedProviders = useMemo(() => {
    const preferred = detectPreferredProvider();
    const providers = [
      {
        name: "Google Calendar",
        icon: <SiGooglecalendar />,
        action: () => window.open(googleUrl, "_blank"),
        key: "google",
      },
      {
        name: "Outlook Online",
        icon: <PiMicrosoftOutlookLogo />,
        action: () => window.open(outlookUrl, "_blank"),
        key: "outlook",
      },
      {
        name: "Yahoo Calendar",
        icon: <CalendarPlus2 />,
        action: () => window.open(yahooUrl, "_blank"),
        key: "yahoo",
      },
      {
        name: "Apple / Outlook Desktop",
        icon: <SiApple />,
        action: downloadICS,
        key: "apple",
      },
    ];
    return [
      ...providers.filter((p) => p.key === preferred),
      ...providers.filter((p) => p.key !== preferred),
    ];
  }, [googleUrl, outlookUrl, yahooUrl]);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className="flex items-center gap-2">
          <CalendarIcon size={18} /> Add to Calendar
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        {sortedProviders.map((provider) => (
          <DropdownMenuItem
            key={provider.key}
            onClick={provider.action}
            className="flex items-center gap-2"
          >
            {provider.icon} {provider.name}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
