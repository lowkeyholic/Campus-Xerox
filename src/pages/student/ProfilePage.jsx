import { useAuth } from '../../context/AuthContext'
import ProfileSummary from '../../components/ProfileSummary'
import DemoNotice from '../../components/DemoNotice'

export default function ProfilePage() {
  const { student } = useAuth()
  return (
    <div className="max-w-xl space-y-4">
      <h1 className="text-2xl font-bold">Profile</h1>
      <ProfileSummary student={student} detailed />
      <DemoNotice>Profile editing and phone verification will be added when the backend is connected.</DemoNotice>
    </div>
  )
}
