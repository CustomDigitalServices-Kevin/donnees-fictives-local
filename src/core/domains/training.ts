import { addDays } from "../date";
import { column, type Context, type Domain } from "../model";
import { person, place } from "../people";
import { anyDay, groupBy, money, say, series, words, text, read } from "./tools";

const courses = words(
  "Excel, les bases=Excel basics|Excel, tableaux croisés=Excel pivot tables|Power BI, premiers rapports=First Power BI reports|Power Apps, première application=First Power Apps app|Power Automate, premiers flux=First Power Automate flows|Gestion de projet=Project management|Prise de parole=Public speaking|Sécurité au travail=Workplace safety|Anglais professionnel=Business English|Accueil des nouveaux=Onboarding",
);
const present = { fr: "Présence confirmée", en: "Attended" };
const others = words("Inscription=Registered|Absence=No show|Annulation=Cancelled");

function buildRegistrations(context: Context, count: number) {
  const { random, rows, language } = context;
  return series(count, (number) => {
    const attended = random.chance(0.75);
    return {
      RegistrationId: number,
      SessionId: read(random.pick(rows("Sessions")), "SessionId"),
      ...person(context, number),
      RegistrationStatus: attended ? present[language] : say(context, others),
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
      build: (context, count) =>
        series(count, (number) => {
          const course = context.random.pick(context.rows("Courses"));
          const start = anyDay(context, 355);
          const { FirstName, LastName } = person(context, number);
          return {
            SessionId: number,
            CourseId: read(course, "CourseId"),
            StartDate: start,
            EndDate: addDays(start, Number(course.DurationDays) - 1),
            City: place(context).City,
            Trainer: `${FirstName} ${LastName}`,
            Seats: 0,
          };
        }),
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
