import { addDays, byDay } from "../date";
import { column, type Context, type Domain } from "../model";
import { calendar, firstDay, lastDay, picker } from "../spread";
import { person, place } from "../people";
import { groupBy, money, say, series, words, text, read } from "./tools";

const courses = words(
  "Excel, les bases=Excel basics|Excel, tableaux croisés=Excel pivot tables|Power BI, premiers rapports=First Power BI reports|Power Apps, première application=First Power Apps app|Power Automate, premiers flux=First Power Automate flows|Gestion de projet=Project management|Prise de parole=Public speaking|Sécurité au travail=Workplace safety|Anglais professionnel=Business English|Accueil des nouveaux=Onboarding",
);
const present = { fr: "Présence confirmée", en: "Attended" };
/** Every session is over on the last evening: realistic data leaves nobody just registered. */
const others = {
  realistic: words("Absence=No show|Annulation=Cancelled"),
  even: words("Inscription=Registered|Absence=No show|Annulation=Cancelled"),
};

/** Few sessions in the summer, none at weekends. */
const season = { months: [85, 100, 115, 95, 100, 110, 30, 5, 110, 130, 130, 50], weekend: 0 };

/** A session ends inside the period and, when the data is realistic, before the weekend. */
function sessionDates(context: Context, day: () => string, days: number) {
  const [first, last] = [firstDay(context), lastDay(context)];
  const fits = (start: string) => {
    const end = addDays(start, days - 1);
    const weekday = new Date(start).getUTCDay();
    const inWeek = weekday > 0 && weekday + days - 1 <= 5;
    return end <= last && (inWeek || context.spread === "even");
  };
  let start = day();
  while (!fits(start)) start = start > first ? addDays(start, -1) : day();
  return { start, end: addDays(start, days - 1) };
}

function buildSessions(context: Context, count: number) {
  const day = calendar(context, season);
  const next = picker(context, context.rows("Courses"), "medium");
  const sessions = Array.from({ length: count }, () => {
    const course = next();
    return { course, ...sessionDates(context, day, Number(course.DurationDays)) };
  }).sort((first, second) => byDay(first.start, second.start));
  return sessions.map(({ course, start, end }, index) => {
    const { FirstName, LastName } = person(context, index + 1);
    return {
      SessionId: index + 1,
      CourseId: read(course, "CourseId"),
      StartDate: start,
      EndDate: end,
      City: place(context).City,
      Trainer: `${FirstName} ${LastName}`,
      Seats: 0,
    };
  });
}

function buildRegistrations(context: Context, count: number) {
  const { random, rows, language } = context;
  return series(count, (number) => {
    const attended = random.chance(0.75);
    return {
      RegistrationId: number,
      SessionId: read(random.pick(rows("Sessions")), "SessionId"),
      ...person(context, number),
      RegistrationStatus: attended ? present[language] : say(context, others[context.spread]),
      Score: attended ? random.int(8, 20) : null,
    };
  });
}

/** Seats are set last, so that no session is overbooked. */
function finish({ rows }: Context) {
  const registrations = groupBy(rows("Registrations"), "SessionId");
  for (const session of rows("Sessions")) {
    session.Seats = Math.max(12, registrations.get(session.SessionId)?.length ?? 0);
  }
}

export const training: Domain = {
  id: "training",
  name: { fr: "Formation", en: "Training" },
  finish,
  tables: [
    {
      id: "Courses",
      name: { fr: "Formations", en: "Courses" },
      count: 10,
      columns: [
        column("CourseId", "FormationId", "integer", "primary"),
        column("CourseTitle", "Titre"),
        column("DurationDays", "DureeJours", "integer"),
        column("Price", "Prix", "decimal"),
      ],
      build: (context, count) =>
        series(count, (number) => {
          const round = Math.floor((number - 1) / courses.length);
          const title = text(courses, number - 1, context.language);
          return {
            CourseId: number,
            CourseTitle: round ? `${title} (${String(round + 1)})` : title,
            DurationDays: context.random.int(1, 5),
            Price: money(context.random, 150, 1800),
          };
        }),
    },
    {
      id: "Sessions",
      name: { fr: "Sessions", en: "Sessions" },
      count: 40,
      columns: [
        column("SessionId", "SessionId", "integer", "primary"),
        column("CourseId", "FormationId", "integer", "Courses"),
        column("StartDate", "DateDebut", "date"),
        column("EndDate", "DateFin", "date"),
        column("City", "Ville"),
        column("Trainer", "Formateur"),
        column("Seats", "Places", "integer"),
      ],
      build: buildSessions,
    },
    {
      id: "Registrations",
      name: { fr: "Inscriptions", en: "Registrations" },
      count: 400,
      columns: [
        column("RegistrationId", "InscriptionId", "integer", "primary"),
        column("SessionId", "SessionId", "integer", "Sessions"),
        column("FirstName", "Prenom"),
        column("LastName", "Nom"),
        column("Email", "Email"),
        column("RegistrationStatus", "StatutInscription"),
        column("Score", "Note", "integer"),
      ],
      build: buildRegistrations,
    },
  ],
};
