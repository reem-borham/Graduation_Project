import { ChevronDown, Shield } from 'lucide-react';

// The five roles from the Figma file. Sign-up and login both use this list.
export const ROLES = ['Energy Operator', 'Energy Planner', 'Electrical Engineer', 'Resident', 'Administrator'] as const;
export type Role = (typeof ROLES)[number];

export function RoleSelect({ value, onChange }: { value: Role; onChange: (role: Role) => void }) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-xs font-medium tracking-wide text-[#D0FEFF]/90">Role</span>
      <div className="relative">
        <Shield
          aria-hidden="true"
          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#3FBFC0]/70"
        />
        <select
          name="role"
          value={value}
          onChange={(e) => onChange(e.target.value as Role)}
          className="w-full cursor-pointer appearance-none rounded-xl border border-white/12 bg-[#040D24]/90 py-3 pl-10 pr-10 text-sm text-[#F2FEFF] [color-scheme:dark] transition-colors duration-200 hover:border-[#3FBFC0]/45 focus:border-[#53F2B8] focus:outline-none focus:ring-2 focus:ring-[#3FBFC0]/35"
        >
          {ROLES.map((role) => (
            <option key={role} value={role} className="bg-[#0B2558] text-[#D0FEFF]">
              {role}
            </option>
          ))}
        </select>
        <ChevronDown
          aria-hidden="true"
          className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#3FBFC0]/80"
        />
      </div>
    </label>
  );
}
