import { ProfilesManager } from "@/components/ProfilesManager";

export const dynamic = "force-dynamic";

export default function ProfilesPage() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-slate-900">Moje profile</h1>
        <p className="text-sm text-slate-600">
          Profil to zestaw warunków: lotniska wylotu, słowa kluczowe kierunku i limit ceny. Oferty są oceniane względem aktywnych profili.
        </p>
      </header>
      <ProfilesManager />
    </div>
  );
}
