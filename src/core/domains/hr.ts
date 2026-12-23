import { addDays, dayOfYear } from "../date";
import { column, type Context, type Domain } from "../model";
import { person, phone, place } from "../people";
import { say, series, text, words, read } from "./tools";

const departments = words(
  "Direction=Management|Finance=Finance|Ressources humaines=Human resources|Informatique=IT|Ventes=Sales|Marketing=Marketing|Production=Operations|Support client=Customer support",
);
const jobs = words(
  "Analyste=Analyst|Assistance=Assistant|Chargé d'affaires=Account manager|Gestionnaire=Coordinator|Responsable de projet=Project manager|Spécialiste=Specialist|Technicien=Technician",
);
const contracts = words("CDI=Permanent|CDI=Permanent|CDD=Fixed-term|Alternance=Apprenticeship");
const leaves = words(
  "Congés payés=Annual leave|Congés payés=Annual leave|Maladie=Sick leave|Formation=Training",
);
const boss = { fr: "Responsable de service", en: "Head of department" };

function buildEmployees(context: Context, count: number) {
  const { random, rows, language, year } = context;
  const units = rows("Departments");
  return series(count, (number) => {
    // The first employee of each department leads it, and reports to number 1.
    const lead = number <= units.length;
    const unit = lead ? number : random.int(1, units.length);
    return {
      EmployeeId: number,
      DepartmentId: unit,
      ManagerId: number === 1 ? null : lead ? 1 : unit,
      ...person(context, number),
      Phone: phone(context),
      JobTitle: lead ? boss[language] : say(context, jobs),
      ContractType: lead ? text(contracts, 0, language) : say(context, contracts),
      HireDate: dayOfYear(year - random.int(1, 15), random.int(0, 364)),
      AnnualSalary: (lead ? random.int(55, 95) : random.int(24, 58)) * 1000,
    };
  });
}

/** Draw again when the employee is already away: only a full calendar can still overlap. */
function buildLeaves(context: Context, count: number) {
  const { random, rows, year } = context;
  const taken = new Set<string>();
  const draw = () => {
    const employee = read(random.pick(rows("Employees")), "EmployeeId");
    const first = random.int(0, 340);
    const days = random.int(1, 14);
    const keys = Array.from(
      { length: days },
      (_, day) => `${String(employee)}/${String(first + day)}`,
    );
    return { employee, first, days, keys };
  };
  return series(count, (number) => {
    let leave = draw();
    for (let tries = 0; tries < 50 && leave.keys.some((key) => taken.has(key)); tries++) {
      leave = draw();
    }
    for (const key of leave.keys) taken.add(key);
    const start = dayOfYear(year, leave.first);
    return {
      LeaveId: number,
      EmployeeId: leave.employee,
      LeaveType: say(context, leaves),
      StartDate: start,
      EndDate: addDays(start, leave.days - 1),
      CalendarDays: leave.days,
      Approved: random.chance(0.9),
    };
  });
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
