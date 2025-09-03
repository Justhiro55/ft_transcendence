import { useEffect, useState } from 'react';
import { api } from '@shared/utils/api.js';

export default function ProfileViewPage() {
  const [profile, setProfile] = useState<{ email: string; displayName?: string; avatar?: string } | null>(null);

  useEffect(() => {
    api.getUserProfile().then(data => {
      if (data) setProfile(data);
    });
  }, []);

  if (!profile) return <div>Loading...</div>;

  return (
    <div style={{ maxWidth: 400, margin: '0 auto', textAlign: 'center' }}>
      {profile.avatar && (
        <img
          src={profile.avatar}
          alt="Avatar"
          style={{ width: 128, height: 128, borderRadius: '50%', marginBottom: 16 }}
        />
      )}
      <h2>{profile.displayName || 'No display name'}</h2>
      <p>{profile.email}</p>
    </div>
  );
}