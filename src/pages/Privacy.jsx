import { Link } from 'react-router-dom'
import { Card, SectionTitle } from '../components/ui.jsx'

export default function Privacy() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <SectionTitle
        eyebrow="Privacy"
        title="Privacy Policy"
        sub="A plain-language summary of information handled by Lakshya AI. The service operator should complete the contact and legal details below before launch."
      />

      <div className="mb-5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
        Launch checklist: add the operator’s legal name, privacy contact, effective date and any applicable retention periods. This summary is not legal advice.
      </div>

      <div className="space-y-4">
        <Card>
          <h2 className="font-bold text-white">1. Information you choose to provide</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-300">
            Your account may contain your name, email, profile photo, education, CGPA, skills, certificates, learning goals, GitHub or LinkedIn links, project details and project screenshots. APAAR / ABC ID is optional and is stored only in your private account record. Do not enter information you do not want stored.
          </p>
        </Card>

        <Card>
          <h2 className="font-bold text-white">2. How information is used</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-300">
            Profile details populate your resume and help calculate a role-guide match. Tutorial completion is saved to your account when signed in. Feedback is used to improve Lakshya AI. The career assistant has no free-text prompt and reads its answers from bundled JSON; it does not send chat messages to a live AI service.
          </p>
        </Card>

        <Card>
          <h2 className="font-bold text-white">3. GitHub data</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-300">
            If you enter a GitHub username, Lakshya AI requests publicly available profile, repository, language, topic and README data from GitHub to suggest skills. The result is approximate, and you can confirm or edit it. Private repositories are not requested. GitHub’s terms and privacy policy also apply to its service.
          </p>
        </Card>

        <Card>
          <h2 className="font-bold text-white">4. Storage and service providers</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-300">
            When Firebase is configured, Firebase Authentication manages sign-in, Firestore stores account information and Firebase Storage holds uploaded photos and screenshots. If Firebase account services are not configured on a deployment, sign-in and account storage are unavailable; Lakshya AI does not create sample accounts or store private profiles as local substitutes. The operator must configure access rules, backups, retention and account-deletion procedures.
          </p>
        </Card>

        <Card>
          <h2 className="font-bold text-white">5. Public portfolio choice</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-300">
            If your profile is public (the default for new accounts), Lakshya AI publishes only the portfolio fields needed for the student directory and recruiter discovery: display name, headline, college, degree, branch, graduation year, CGPA, profile photo, GitHub link, skills and project title, description, technologies and links. Account email, phone number, learning goals and APAAR / ABC ID are never included — your email is shared with a recruiter only if you accept their connect request. Keep sensitive information out of public project descriptions and links. Set your profile to private to remove its directory entry.
          </p>
        </Card>

        <Card>
          <h2 className="font-bold text-white">6. Projects and reviews</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-300">
            Project information is displayed in your private account; selected portfolio details may be displayed publicly if you opt in. Do not submit confidential employer, customer or academic material. A Verified badge is intended to indicate a human review; the operator must protect review records against unauthorised changes.
          </p>
        </Card>

        <Card>
          <h2 className="font-bold text-white">7. Retention and your choices</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-300">
            You can edit your profile, delete projects, change portfolio visibility or sign out. The service operator must provide an account-deletion process and define retention periods for Firebase records and uploaded files. Contact the operator at the privacy contact published with the production service to request access or deletion.
          </p>
        </Card>

        <Card>
          <h2 className="font-bold text-white">8. Security and children</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-300">
            No internet service can guarantee absolute security. Lakshya AI uses Firebase access rules when configured; the operator must review those rules before launch. This student-focused service is not intended for children under 13; local age and consent rules may set a higher threshold.
          </p>
        </Card>

        <Card>
          <h2 className="font-bold text-white">9. Changes and contact</h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-300">
            This policy may change as Lakshya AI develops. Add the operator’s legal name, effective date and privacy contact before launch. For product comments, use the <Link to="/" className="text-brand-300 hover:text-brand-200">Lakshya AI</Link> feedback form.
          </p>
          <p className="mt-3 text-xs text-slate-500">Draft updated: December 10, 2026.</p>
        </Card>
      </div>
    </div>
  )
}
