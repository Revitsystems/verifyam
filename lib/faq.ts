export type FaqItem = { question: string; answer: string }
export type FaqGroup = { id: string; title: string; items: FaqItem[] }

export const FAQ_GROUPS: FaqGroup[] = [
  {
    id: 'checking',
    title: 'Checking a product',
    items: [
      { question: 'Where do I find the code?', answer: 'Look for the Verifyam QR code on the label or packaging, or a NAFDAC Registration Number (NRN) such as 04-3275.' },
      { question: 'Do I need an account?', answer: 'No. Anyone can check a product for free. An account only lets you keep a history of your checks.' },
      { question: 'The camera will not open. What can I do?', answer: 'Allow camera access for this site in your browser settings, or simply type the code or NAFDAC number instead.' },
      { question: 'Does it matter if I type dashes or spaces?', answer: 'No. We ignore dashes, spaces and capital letters when matching a code.' },
    ],
  },
  {
    id: 'results',
    title: 'Understanding results',
    items: [
      { question: 'Does a matching code mean the product is safe?', answer: 'It means the code matches an active record from the manufacturer. It does not confirm storage conditions or rule out packaging tampering, so always inspect the product too.' },
      { question: 'Why does it say the code has been checked many times?', answer: 'Genuine items are usually checked only a few times. A code checked very often may have been copied onto fake products.' },
      { question: 'My code was not recognised. Is the product fake?', answer: 'Not always. First re-enter the code carefully. If it is still not recognised, do not use the product and report it to us.' },
      { question: 'How does NAFDAC checking work?', answer: 'Verifyam can cross-check NAFDAC Registration Numbers against its local NAFDAC Greenbook registry snapshot. Because Verifyam is an independent service, always confirm directly on greenbook.nafdac.gov.ng if you are unsure.' },
    ],
  },
  {
    id: 'manufacturers',
    title: 'For manufacturers',
    items: [
      { question: 'How do I join?', answer: 'Send a manufacturer onboarding request. After review, we send you an invite link to create your organisation and console account.' },
      { question: 'Can I recall a product?', answer: 'Yes. Change its status to recalled in your console and every new check shows the recall warning immediately.' },
      { question: 'Can I see who checked my products?', answer: 'You see check activity and results for your own organisation, but not personal details of the people checking.' },
    ],
  },
]
