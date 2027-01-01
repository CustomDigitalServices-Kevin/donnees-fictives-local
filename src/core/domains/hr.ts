import { addDays, byDay, dayOfYear } from "../date";
import { column, type Cell, type Context, type Domain } from "../model";
import { calendar, firstDay, lastDay, picker } from "../spread";
import { person, phone, place } from "../people";
import { say, series, text, words, read } from "./tools";

const departments = words(
  "Direction=Management|Finance=Finance|Ressources humaines=Human resources|Informatique=IT|Ventes=Sales|Marketing=Marketing|Production=Operations|Support client=Customer support",
);
const jobs = words(
  "Analyste=Analyst|Assistance=Assistant|Chargé d'affaires=Account manager|Gestionnaire=Coordinator|Responsable de projet=Project manager|Spécialiste=Specialist|Technicien=Technician",
);
/** The first two are permanent; the others are short, so they were signed recently. */
const contracts = words("CDI=Permanent|CDI=Permanent|CDD=Fixed-term|Alternance=Apprenticeship");
const leaves = words(
  "Congés payés=Annual leave|Congés payés=Annual leave|Maladie=Sick leave|Formation=Training",
);
const boss = { fr: "Responsable de service", en: "Head of department" };

/** Leaves gather around the summer and the end of the year, and start on working days. */
const season = { months: [60, 80, 70, 90, 90, 70, 190, 220, 50, 80, 60, 140], weekend: 0 };

function buildEmployees(context: Context, count: number) {
  const { random, rows, language, year, years, spread } = context;
  const units = rows("Departments");
  const team = picker(context, units, "medium");
  const hired = (permanent: boolean) =>
    permanent || spread === "even"
      ? dayOfYear(year - years + 1 - random.int(1, 15), random.int(0, 364))
      : addDays(firstDay(context), -random.int(1, 540));
  return series(count, (number) => {
    // The first employee of each department leads it, and reports to number 1.
    const lead = number <= units.length;
    const contract = lead ? 0 : random.int(0, contracts.length - 1);
    const unit = lead ? number : Number(read(team(), "DepartmentId"));
    return {
      EmployeeId: number,
      DepartmentId: unit,
      ManagerId: number === 1 ? null : lead ? 1 : unit,
      ...person(context, number),
      Phone: phone(context),
      JobTitle: lead ? boss[language] : say(context, jobs),
      ContractType: text(contracts, contract, language),
      HireDate: hired(contract < 2),
      AnnualSalary: (lead ? random.int(55, 95) : random.int(24, 58)) * 1000,
    };
  });
}

/** Most leaves that start in a year for an employee: more than a third of the working days stay free. */
const LEAVES_A_YEAR = 12;
const LONGEST = 14;

function buildLeaves(context: Context, count: number) {
  const { random, rows } = context;
  const taken = new Set<string>();
  const starts = new Map<string, number>();
  const yearOf = ({ employee, start }: { employee: Cell; start: string }) =>
    `${String(employee)}/${start.slice(0, 4)}`;
  const end = lastDay(context);
  const day = calendar(context, season);
  const draw = () => ({
    employee: read(random.pick(rows("Employees")), "EmployeeId"),
    start: day(),
    days: random.int(1, LONGEST),
  });
  const keys = ({ employee, start, days }: ReturnType<typeof draw>) =>
    Array.from({ length: days }, (_, index) => `${String(employee)}/${addDays(start, index)}`);
  const fits = (leave: ReturnType<typeof draw>) =>
    (starts.get(yearOf(leave)) ?? 0) < LEAVES_A_YEAR &&
    addDays(leave.start, leave.days - 1) <= end &&
    !keys(leave).some((key) => taken.has(key));
  const leavesFound = Array.from({ length: count }, () => {
    let leave = draw();
    // Ends: the table is never longer than 12 a year for each employee, and each of them keeps free days.
    while (!fits(leave)) leave = draw();
    for (const key of keys(leave)) taken.add(key);
    starts.set(yearOf(leave), (starts.get(yearOf(leave)) ?? 0) + 1);
    return leave;
  }).sort((first, second) => byDay(first.start, second.start));
  return leavesFound.map(({ employee, start, days }, index) => ({
    LeaveId: index + 1,
    EmployeeId: employee,
    LeaveType: say(context, leaves),
    StartDate: start,
    EndDate: addDays(start, days - 1),
    CalendarDays: days,
    Approved: random.chance(0.9),
  }));
}

export const hr: Domain = {
  id: "hr",
  name: { fr: "RH", en: "HR" },
  tables: [
    {
      id: "Departments",
      name: { fr: "Services", en: "Departments" },
      count: 8,
      columns: [
        column("DepartmentId", "ServiceId", "integer", "primary"),
        column("DepartmentName", "NomService"),
        column("City", "Ville"),
      ],
      build: (context, count) =>
        series(count, (number) => {
          const name = text(departments, number - 1, context.language);
          const round = Math.floor((number - 1) / departments.length);
          return {
            DepartmentId: number,
            DepartmentName: round ? `${name} ${String(round + 1)}` : name,
            City: place(context).City,
          };
        }),
    },
    {
      id: "Employees",
      name: { fr: "Employes", en: "Employees" },
      count: 120,
      atLeast: "Departments",
      columns: [
        column("EmployeeId", "EmployeId", "integer", "primary"),
        column("DepartmentId", "ServiceId", "integer", "Departments"),
        column("ManagerId", "ResponsableId", "integer", "Employees"),
        column("FirstName", "Prenom"),
        column("LastName", "Nom"),
        column("Email", "Email"),
        column("Phone", "Telephone"),
        column("JobTitle", "Poste"),
        column("ContractType", "TypeContrat"),
        column("HireDate", "DateEmbauche", "date"),
        column("AnnualSalary", "SalaireAnnuel", "decimal"),
      ],
      build: buildEmployees,
    },
    {
      id: "Leaves",
      name: { fr: "Absences", en: "Leaves" },
      count: 300,
      perYear: { table: "Employees", max: LEAVES_A_YEAR },
      columns: [
        column("LeaveId", "AbsenceId", "integer", "primary"),
        column("EmployeeId", "EmployeId", "integer", "Employees"),
        column("LeaveType", "TypeAbsence"),
        column("StartDate", "DateDebut", "date"),
        column("EndDate", "DateFin", "date"),
        column("CalendarDays", "JoursCalendaires", "integer"),
        column("Approved", "Approuvee", "boolean"),
      ],
      build: buildLeaves,
    },
  ],
};
