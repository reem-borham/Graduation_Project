// The five roles from the Figma file. Sign-up and login both use this list.
export const ROLES = ['Energy Operator', 'Energy Planner', 'Electrical Engineer', 'Resident', 'Administrator'] as const;
export type Role = (typeof ROLES)[number];

export function RoleSelect({ value, onChange }: { value: Role; onChange: (role: Role) => void }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium text-[#F5F5FA]/80">Role</span>
      <select
        name="role"
        value={value}
        onChange={(e) => onChange(e.target.value as Role)}
        className="w-full rounded-xl border border-white/10 bg-[#080B20] px-3.5 py-3 text-sm text-[#F5F5FA] [color-scheme:dark] focus:border-[#7AA2F7] focus:outline-none focus:ring-2 focus:ring-[#7AA2F7]/30"
      >
        {ROLES.map((role) => (
          <option key={role} value={role}>
            {role}
          </option>
        ))}
      </select>
    </label>
  );
}