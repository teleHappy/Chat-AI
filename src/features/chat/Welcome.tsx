import { CalendarDays, MailOpen, MessageCircle, PenLine } from 'lucide-react';

const cards = [
  { title: 'Draft email', description: 'Generate email for any occasion you need.', prompt: 'Help me draft a clear and friendly email.', Icon: MailOpen },
  { title: 'Write an Essay', description: 'Generate essay for any occasion you need.', prompt: 'Help me outline an essay on a topic of my choice.', Icon: PenLine },
  { title: 'Planning', description: 'Plan for any occasion, from holiday to family.', prompt: 'Help me make a practical plan for an upcoming trip.', Icon: CalendarDays },
  { title: 'Assistant', description: 'Become your personal assistant. Helping you.', prompt: 'Help me organize my tasks for today.', Icon: MessageCircle },
];

export function Welcome({ submit, disabled }: { submit: (prompt: string) => void; disabled: boolean }) {
  return <section className="welcome" aria-labelledby="welcome-title">
    <h1 id="welcome-title">Hey, I’m Chat AI. <span>Your AI assistant and companion for any occasion.</span></h1>
    <div className="quickstarts">
      {cards.map(({ title, description, prompt, Icon }) =>
        <button className="quickstart" key={title} onClick={() => submit(prompt)} disabled={disabled}>
          <span className="quickstart-icon"><Icon size={20} aria-hidden="true" /></span>
          <strong>{title}</strong><span>{description}</span>
        </button>)}
    </div>
  </section>;
}
