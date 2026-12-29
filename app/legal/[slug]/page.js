import Link from 'next/link';
import OwnerBrand from '@/components/OwnerBrand';
import './legal.css';
const docs={
 terms:{title:'Terms of Service',intro:'These terms explain the rules for using CORSA Business, our business-management and customer-booking platform.',sections:[
 ['Operator identity and location','The service operator is CORSA Business, operating under the company/brand CORSA. CORSA Business operates from Cameroon. In these terms, “CORSA Business”, “CORSA”, “we”, “us” and “our” refer to the operator of the CORSA Business service under CORSA. CORSA Business is the name of the service and does not, by itself, state that a separately incorporated legal entity exists.'],
 ['About CORSA Business','CORSA Business provides tools that help independent businesses publish service information, receive appointment requests, manage customer conversations and configure an AI-assisted front desk.'],
 ['Accounts and eligibility','You must provide accurate registration information, keep your login credentials confidential and promptly tell us if you suspect unauthorized access. You are responsible for activity carried out through your account. You must be legally able to enter into these terms.'],
 ['Business owner responsibilities','You are responsible for the accuracy of your business profile, services, prices, availability, opening hours, booking decisions, customer communications and published policies. You must have permission to upload images and personal information. Do not use the service for unlawful, deceptive, abusive or harmful activity.'],
 ['Customer bookings and communications','CORSA Business supplies booking and messaging tools. Each business remains responsible for fulfilling its services, confirming or declining requests, handling customer complaints and communicating changes. A booking is subject to the status shown to the customer and the business’s published policies.'],
 ['AI-assisted responses','AI responses are automated assistance and may be incomplete or incorrect. Business owners must review their AI instructions, monitor conversations and take over when human judgment is needed. Do not rely on AI output as professional, medical, legal or financial advice.'],
 ['Plans, trials and payments','Plan prices, trial periods and payment instructions are displayed in the product or at checkout and may be updated with notice. A trial may end automatically. Paid features may be limited when a subscription expires or a payment is not confirmed. Third-party payment provider terms may also apply.'],
 ['Availability and changes','We work to keep the service available and secure, but do not promise uninterrupted or error-free operation. We may maintain, update, suspend or discontinue features where reasonably necessary, including for security, legal or operational reasons.'],
 ['Suspension and termination','We may restrict or suspend access for suspected fraud, security threats, unlawful use, serious breaches of these terms or non-payment. You may stop using the service and request account assistance through our support contact. Certain records may need to be retained where required by law or for legitimate operational purposes.'],
 ['Intellectual property','The CORSA Business software, branding and platform materials belong to their respective owners and may not be copied or misused without permission. You retain responsibility for and rights in content you submit, while granting us the limited permission needed to host and process it to provide the service.'],
 ['Liability','To the extent permitted by applicable law, the service is provided on an “as available” basis. We are not responsible for disputes between a business and its customers, inaccurate information supplied by users, third-party service failures or indirect losses that the law allows us to exclude. Nothing in these terms limits liability that cannot legally be limited.'],
 ['Changes and contact','We may update these terms as the platform evolves. The revised version will be published on this page with an updated effective date. Questions can be sent through our official WhatsApp support contact.']
 ]},
 privacy:{title:'Privacy Policy',intro:'This policy describes how CORSA Business handles information when business owners and their customers use the platform.',sections:[
 ['Information we may process','Depending on platform use, information may include account names and email addresses, business names and contact details, service and booking details, customer names and phone numbers, optional email addresses, customer messages, uploaded business images, subscription and payment references, and technical or security logs.'],
 ['How information is used','We use information to create and secure accounts, operate business workspaces, display public business pages, schedule and manage bookings, deliver messages and notifications, provide AI-assisted replies, process subscriptions, prevent abuse, troubleshoot issues and meet legal obligations.'],
 ['Public business pages','Business owners choose information to publish on their public pages, such as business name, description, address, contact details, services, prices and opening hours. Do not submit personal information for public display unless you intend it to be visible to visitors.'],
 ['Service providers','The platform may rely on providers for hosting and database services, image storage, AI processing, payment processing and email delivery. Depending on enabled features, these may include Vercel, Firebase, Cloudinary, Google Gemini, Fapshi and Resend. Those providers process information under their own terms and privacy documentation.'],
 ['AI and customer messages','When AI assistance is enabled, relevant business information and conversation content may be sent to the configured AI provider to generate a response. Business owners should not enter sensitive personal information into AI instructions or encourage customers to share information that is not needed for the service.'],
 ['Retention and security','We retain information for as long as needed to operate the service, maintain business records, resolve disputes, enforce agreements and comply with law. We use technical and organizational safeguards, but no internet service can guarantee absolute security. Users should protect passwords and report suspected account compromise promptly.'],
 ['Your choices and requests','Depending on applicable law, individuals may have rights to request access, correction or deletion of personal information, or to object to certain processing. Business customers may need to contact the business that collected their booking information. Requests about CORSA accounts can be sent to our support contact.'],
 ['Children','CORSA Business is designed for business owners and their customers, not for children to create accounts independently. Do not knowingly submit children’s personal information unless necessary, lawful and appropriately authorized.'],
 ['International processing','Service providers may process or store information in countries other than Cameroon. Information may be transferred across borders subject to provider safeguards and applicable law.'],
 ['Who operates the service and privacy contact','CORSA Business is the service operator, operating under CORSA, in Cameroon. For privacy questions, access or correction requests, deletion requests, or other data-protection concerns, contact us at Corsamail@gelstormtoys.com. You may also use roschebori14@gmail.com as an alternative contact. Please include enough information for us to understand and respond to your request, but do not send passwords or payment PINs.']
 ]},
 cancellation:{title:'Cancellation & Refund Policy',intro:'This policy explains subscription cancellation and refund handling for CORSA Business. It does not replace any mandatory rights under applicable law.',sections:[
 ['Free trial','Where a free trial is offered, the trial duration and end date are shown during registration or in the billing area. You can stop using the service before the trial ends. A trial does not guarantee that every feature or integration will be available.'],
 ['Subscription cancellation','A business owner may request cancellation of a subscription by contacting CORSA support. Unless the product explicitly confirms otherwise, cancellation stops a future renewal and does not automatically reverse a payment already completed. Keep your payment reference when contacting support.'],
 ['Refund requests','If you believe you were charged in error, paid more than once, or did not receive the subscription period purchased, contact support with your registered email, payment reference, amount and date. We will review the transaction and respond.'],
 ['Refund assessment','Refund eligibility depends on the circumstances, payment-provider confirmation and applicable law. Where a refund is approved, processing time may depend on the payment provider and receiving financial institution. We do not promise an instant reversal.'],
 ['Third-party payment providers','Payments may be processed through Fapshi or another provider shown at checkout. Provider transaction records and processing rules may apply. A pending payment is not treated as confirmed until the provider verifies it.'],
 ['Contact support','CORSA Business operates under CORSA in Cameroon. For cancellation or refund assistance, email Corsamail@gelstormtoys.com or roschebori14@gmail.com, or contact CORSA on WhatsApp at +237 690 479 077. Include your payment reference. Do not send passwords, PINs or full payment-card details.']
 ]},
 cookies:{title:'Cookie Notice',intro:'This notice explains the use of browser storage and similar technologies by CORSA Business.',sections:[
 ['Essential storage','The service may use browser cookies or similar storage to keep users signed in, protect sessions, remember customer chat access and support core product functions. These technologies are necessary for the service to work.'],
 ['Preferences and functionality','Some browser storage may remember choices or improve the experience, such as a customer’s active chat session. Clearing browser data may sign you out or reset these preferences.'],
 ['Analytics and advertising','This notice does not claim that optional analytics or advertising cookies are currently active. If these technologies are introduced, this page should be updated to explain their purpose and available choices before they are used where required.'],
 ['Managing storage','You can manage or clear cookies and site storage through your browser settings. Blocking essential storage may prevent sign-in, chat continuity or other features from working.'],
 ['Contact','CORSA Business operates under CORSA in Cameroon. Questions about this notice can be sent to Corsamail@gelstormtoys.com or roschebori14@gmail.com, or through the WhatsApp support contact on our website.']
 ]}
};
export function generateStaticParams(){return Object.keys(docs).map(slug=>({slug}))}
export async function generateMetadata({params}){const {slug:routeSlug}=await params;const d=docs[routeSlug];return {title:d?d.title+' | CORSA Business':'Legal | CORSA Business',description:d?.intro||'CORSA Business legal information.'}}
const order=['terms','privacy','cancellation','cookies'];
const short={terms:'Terms',privacy:'Privacy',cancellation:'Refunds',cookies:'Cookies'};
const EFFECTIVE='15 December 2026';
export default async function LegalPage({params}){
 const {slug:routeSlug}=await params;
 const doc=docs[routeSlug];
 if(!doc)return <main className="owner-ui lg"><section className="lg-hero"><div className="lg-bar"><OwnerBrand/><Link href="/">← Back to home</Link></div><div className="lg-title"><h1>Page not found</h1><p>This legal document does not exist.</p></div></section><div className="lg-body"><Link className="btn" href="/legal/terms">View our terms</Link></div></main>;
 return <main className="owner-ui lg">
  <section className="lg-hero">
   <div className="lg-bar"><OwnerBrand/><Link href="/">← Back to home</Link></div>
   <div className="lg-title"><span className="lg-kicker">Legal</span><h1>{doc.title}</h1><p>{doc.intro}</p><small>Effective {EFFECTIVE}</small></div>
  </section>
  <nav className="lg-tabs" aria-label="Legal documents">{order.map(k=><Link key={k} href={'/legal/'+k} aria-current={k===routeSlug?'page':undefined}>{short[k]}</Link>)}</nav>
  <div className="lg-body">
   <aside className="lg-toc" aria-label="On this page"><b>On this page</b><ol>{doc.sections.map(([title],n)=><li key={title}><a href={'#s'+(n+1)}>{title}</a></li>)}</ol></aside>
   <article className="lg-doc">
    {doc.sections.map(([title,body],n)=><section key={title} id={'s'+(n+1)}><h2><span>{n+1}</span>{title}</h2><p>{body}</p></section>)}
    <div className="lg-contact"><div><b>Questions about this document?</b><p>CORSA Business · Operating under CORSA · Cameroon</p><p>Email: <a href="mailto:Corsamail@gelstormtoys.com">Corsamail@gelstormtoys.com</a></p><p>Alternative email: <a href="mailto:roschebori14@gmail.com">roschebori14@gmail.com</a></p><p>WhatsApp: +237 690 479 077</p></div><a className="btn" href="mailto:Corsamail@gelstormtoys.com">Email support</a></div>
   </article>
  </div>
  <footer className="lg-footer">© {new Date().getFullYear()} CORSA Business · {order.map((k,n)=><span key={k}>{n>0&&' · '}<Link href={'/legal/'+k}>{short[k]}</Link></span>)}</footer>
 </main>;
}
