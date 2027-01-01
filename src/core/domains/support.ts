import { addDays, daysBetween } from "../date";
import { column, type Context, type Domain } from "../model";
import { calendar, lastDay, picker, workday } from "../spread";
import { person } from "../people";
import { say, series, share, text, words, read } from "./tools";

const teams = words("Niveau 1=Tier 1|Niveau 1=Tier 1|Niveau 2=Tier 2|Applications=Applications");
const subjects = words(
  "Mot de passe oublié=Forgotten password|Imprimante hors ligne=Printer offline|Accès refusé au dossier=Folder access denied|Lenteur de l'application=Slow application|Erreur à l'enregistrement=Error when saving|Demande de matériel=Hardware request|Synchronisation bloquée=Sync stuck|Écran noir au démarrage=Black screen at startup",
);
const priorities = words("Basse=Low|Normale=Normal|Normale=Normal|Haute=High|Urgente=Urgent");
/** Longest time to close a ticket, in days, for each priority above. */
const delays = [20, 12, 12, 5, 2];
/** Tickets follow the return from holidays and office hours. */
const season = { months: [130, 105, 100, 95, 90, 90, 65, 60, 140, 110, 100, 75], weekend: 0.08 };
const open = words("Nouveau=New|En cours=In progress|En attente=On hold");
const closed = { fr: "Fermé", en: "Closed" };
const agentSays = words(
  "Nous prenons votre demande en charge.=We are looking into your request.|Pouvez-vous préciser l'heure de l'incident ?=Can you tell us when it happened?|Un correctif a été appliqué.=A fix has been applied.",
);
const userSays = words(
  "Le problème est toujours présent.=The problem is still there.|Voici une capture d'écran.=Here is a screenshot.|Merci, cela fonctionne.=Thank you, it works.",
);
const authors = {
  agent: { fr: "Support", en: "Support" },
  user: { fr: "Demandeur", en: "Requester" },
};

/** Closing date, or null: on the last evening, mostly recent tickets are still open. */
function closing(context: Context, openedOn: string, end: string, priority: number) {
  const { random, spread } = context;
  if (spread === "even" && random.chance(0.2)) return null;
  const longest = spread === "even" ? 12 : (delays[priority] ?? 0);
  const closedOn = workday(context, addDays(openedOn, random.int(0, longest)), openedOn);
  return closedOn > end || (spread === "realistic" && random.chance(0.03)) ? null : closedOn;
}

function buildTickets(context: Context, count: number) {
  const { random, rows, language } = context;
  const dates = Array.from({ length: count }, calendar(context, season)).sort();
  const subject = picker(context, subjects, "medium");
  const end = lastDay(context);
  return series(count, (number) => {
    const openedOn = dates[number - 1] ?? "";
    const priority = random.int(0, priorities.length - 1);
    const closedOn = closing(context, openedOn, end, priority);
    return {
      TicketId: number,
      AgentId: read(random.pick(rows("Agents")), "AgentId"),
      RequesterEmail: person(context, number).Email,
      Subject: subject()[language],
      Priority: text(priorities, priority, language),
      TicketStatus: closedOn ? closed[language] : say(context, open),
      OpenedOn: openedOn,
      ClosedOn: closedOn,
    };
  });
}

function buildMessages(context: Context, count: number) {
  const { random, rows, language } = context;
  const parents = share(random, rows("Tickets"), count);
  const end = lastDay(context);
  let ticket: unknown;
  let sentOn = "";
  return series(count, (number) => {
    const parent = parents[number - 1] ?? {};
    // The requester writes first, then dates only move forward and stop at the closing or on the last evening.
    const first = parent.TicketId !== ticket;
    if (first) sentOn = String(parent.OpenedOn);
    ticket = parent.TicketId;
    const last = parent.ClosedOn === null ? end : String(parent.ClosedOn);
    if (!first) sentOn = addDays(sentOn, random.int(0, Math.min(3, daysBetween(sentOn, last))));
    const byAgent = !first && random.chance(0.5);
    return {
      MessageId: number,
      TicketId: read(parent, "TicketId"),
      SentOn: sentOn,
      Author: authors[byAgent ? "agent" : "user"][language],
      MessageText: first ? read(parent, "Subject") : say(context, byAgent ? agentSays : userSays),
    };
  });
}

export const support: Domain = {
  id: "support",
  name: { fr: "Support", en: "Support" },
  tables: [
    {
      id: "Agents",
      name: { fr: "Agents", en: "Agents" },
      count: 12,
      columns: [
        column("AgentId", "AgentId", "integer", "primary"),
        column("FirstName", "Prenom"),
        column("LastName", "Nom"),
        column("Email", "Email"),
        column("Team", "Equipe"),
      ],
      build: (context, count) =>
        series(count, (number) => ({
          AgentId: number,
          ...person(context, number),
          Team: say(context, teams),
        })),
    },
    {
      id: "Tickets",
      name: { fr: "Tickets", en: "Tickets" },
      count: 400,
      columns: [
        column("TicketId", "TicketId", "integer", "primary"),
        column("AgentId", "AgentId", "integer", "Agents"),
        column("RequesterEmail", "EmailDemandeur"),
        column("Subject", "Sujet"),
        column("Priority", "Priorite"),
        column("TicketStatus", "StatutTicket"),
        column("OpenedOn", "DateOuverture", "date"),
        column("ClosedOn", "DateFermeture", "date"),
      ],
      build: buildTickets,
    },
    {
      id: "Messages",
      name: { fr: "Messages", en: "Messages" },
      count: 1200,
      atLeast: "Tickets",
      columns: [
        column("MessageId", "MessageId", "integer", "primary"),
        column("TicketId", "TicketId", "integer", "Tickets"),
        column("SentOn", "DateEnvoi", "date"),
        column("Author", "Auteur"),
        column("MessageText", "TexteMessage"),
      ],
      build: buildMessages,
    },
  ],
};
