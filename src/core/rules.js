// The community rules and the terms of use. The app shows them and the website is built from the same text.
// Change EDITION only when the meaning changes: everybody is then asked again at the next start.
export const EDITION = '2026-12-20', DATED = '20 December 2026', AGE = 13;

/** [title, in short, examples of what is not allowed] */
export const RULES = [
  ['Protect children', 'Nothing that harms, sexualises or exploits anyone under 18. There are no exceptions, also not for jokes, drawings or pictures made with AI.', [
    'Sexual pictures, videos, sounds or texts about anyone under 18, or asking for them',
    'Getting close to a child for sexual purposes, or asking a child for pictures or a secret meeting',
    'Blackmail with pictures of a child',
    'Links to such content, or praise for it']],
  ['No threats, violence or terror', 'Nobody may be made afraid for their life, their body or their home.', [
    'Threatening to hurt someone, or calling on others to do it',
    'Planning, supporting or praising terror or violent groups',
    'Real violence or cruelty to people or animals, shown to shock or for fun',
    'False emergency calls to send the police to someone']],
  ['No bullying or harassment', 'If someone asks you to stop, stop.', [
    'Insulting, shaming or frightening a person again and again',
    'Sexual messages or pictures that nobody asked for',
    'Following someone to other servers, or coming back with another account after being removed',
    'Calling on a group to go after a person or a server']],
  ['No hate', 'Never attack people for who they are.', [
    'Attacks because of origin, skin colour, religion, disability, sex, gender, sexual orientation, age or illness',
    'Symbols, names or songs of hate groups, used to support them',
    'Denying or praising genocide or other crimes against people']],
  ['No push to self-harm', 'Someone who is not well needs help, not a push.', [
    'Encouraging suicide, self-harm or an eating disorder',
    'Showing or explaining how to do it',
    'Dangerous challenges']],
  ['Sexual content only among adults', 'Only where every person in the server or chat is an adult, wants to see it, and the law allows it.', [
    'Any sexual content where someone under 18 is, or could be',
    'Private sexual pictures or videos of a person who did not agree to share them, also when they are made or changed with AI',
    'Sexual violence, or sex for money']],
  ['Respect privacy', 'What people tell or show you here stays here, unless they agree.', [
    'Sharing real names, addresses, phone numbers, documents, passwords or private pictures of others',
    'Recording a call, camera or shared screen without telling everyone first and getting their yes',
    'Looking for the IP address or the place of a person, or using it against them']],
  ['No scams and no false names', 'Be honest about who you are and what you want.', [
    'Tricking people out of money, accounts, codes or personal data',
    'Pretending to be another person, a company, TidySweep Software or Microsoft',
    'Pictures, voices or videos that fake a real person in order to fool people']],
  ['No harmful files or attacks', 'Do not harm the PC, account or connection of anyone.', [
    'Viruses, spying programs, or links and files that hide what they do',
    'Attacking or overloading the connection of a person, or helping others to do it',
    'Breaking into accounts, PCs or servers']],
  ['Nothing illegal', 'What is against the law is against the rules here too.', [
    'Trade in drugs, weapons, stolen things, false documents or stolen data',
    'Planning a crime or helping with one',
    'Gambling or selling where the law does not allow it']],
  ['Share only what you may share', 'Films, shows, music, games, programs and pictures belong to someone.', [
    'Sending or streaming a work of others without permission',
    'Getting around copy protection',
    'Cracked programs, stolen keys or shared paid accounts']],
  ['Use Yapyard fairly', 'It is made for friends.', [
    'Spam, advertising nobody asked for, or invitations to strangers in large numbers',
    'Getting around a block, a removal, a role or a limit, also with a changed version of the app',
    'False reports about someone']],
];

/** What the host of a server takes on. */
export const HOST = ['Invite only people you know, and keep invitations away from the public.',
  'When you learn about something that breaks the rules, delete it and remove the person soon.',
  'If someone under 18 is in your server, keep everything in it suitable for them.',
  'Do not run a server whose purpose breaks these rules or the law.',
  'Choose moderators you trust. You answer for how your server is run.',
  'Bring in old messages from elsewhere only if you may share them.'];

/** What happens then. Says only what is really possible without a server of ours. */
export const THEN = ['The host and the moderators can delete messages and remove people. Everybody can leave, and can block private messages from a person.',
  'You can report a message, a person or a server to TidySweep Software. We read every report. We can advise you, refuse our help to people who break the rules, and pass what we were sent to the police or another authority.',
  'Yapyard has no server of ours with your chats. We cannot read them, delete something on the PCs of others or lock an account. So the host is the one who can act at once.',
  'If a person is in danger, call the emergency number or the police first. Never save, copy or send pictures that show harm to a child, also not to us.'];

/** [title, paragraphs] */
export const TERMS = [
  ['About these terms', ['These terms are between you and TidySweep Software, the maker of Yapyard. You agree to them before you use the app. The community rules are part of them. If you do not agree, please do not use Yapyard.']],
  ['Who may use Yapyard', [`You must be at least ${AGE} years old, or older if the law of your country asks for it. If you are not an adult yet, a parent or guardian has to agree and is responsible for how you use Yapyard.`]],
  ['You are responsible for what you do', ['Everything you write, say, show, send or stream comes from you, not from us. You need the right to share it, and you answer for it under the law.', 'Yapyard is a tool that connects PCs. We do not make, choose, check or support what people share with it, and their words are not our opinion.', 'If you make a server, you are its host. You decide who is in it, and you take on the duties of a host in the community rules.']],
  ['What we can and cannot do', ['Your chats, files and calls go straight between the PCs of the people in them. We have no copy. We cannot look into them, stop them, delete them or bring them back.', 'Friends keep copies of what you send. When you delete a message, the apps of your friends delete it too once they hear about it, but we cannot promise that no copy is left.']],
  ['Risks you should know', ['Because PCs connect directly, the PC of a friend needs your IP address, and a person with special tools could find it. Join only servers of people you trust.', 'Yapyard does not check files for viruses. Open only files from people you trust, and use an antivirus program.', 'Others can save or record what you say, show or send, without Yapyard knowing it.', 'Yapyard is not for emergencies. You cannot call the police, an ambulance or the fire service with it.']],
  ['Your account', ['Your account is made on your PC, and nobody can reset it. Keep your PC, your backup and your codes for other PCs safe. What is done with your account counts as done by you, unless you can show that it was not you.']],
  ['Other services', ['Links, GIFs, YouTube videos and messages brought from Discord come from other companies. Their own terms count there, and we are not responsible for them.']],
  ['No guarantee', ['Yapyard is free and is offered as it is. We work to make it good and safe, but as far as the law allows we do not promise that it always works, is free of faults, reaches everyone or keeps your data. Keep your own copies of what matters to you.']],
  ['What we are responsible for', ['As far as the law allows, TidySweep Software is not responsible for what users or other people say, share or do, for what happens between people who met through Yapyard, or for lost data, lost money or other damage from using or not being able to use the app.', 'This does not take away rights that the law gives you and that cannot be given up, for example as a consumer. It also does not limit our responsibility where the law forbids that, for example for harm we cause on purpose.']],
  ['If you cause a claim against us', ['If someone makes a claim against TidySweep Software because you broke these terms, the community rules or the law, you take over the costs that come from it, as far as the law allows.']],
  ['Police and courts', ['We follow valid orders of the authorities. We can only hand over what we have: the emails people sent us. We do not have chats, calls, files or lists of users.']],
  ['Breaking the terms', ['Yapyard may not be used to break the law or the community rules. If you do that, you have to stop using it. You can stop at any time: leave your servers and remove the app.', 'The source code of Yapyard has its own open licence, Apache 2.0. These terms are about using the app and do not change that licence.']],
  ['Changes', ['When something important changes, Yapyard shows you the new text and asks again. If one part of these terms does not hold under the law, the rest still counts.']],
];
