// Desktop and Android must ask before sending an original photo that couldn't be cleaned.
export async function stagePicked(host, file, ask = message => window.confirm(message)) {
  const stage = async mode => await host.stage(file, mode) ??
    host.stageBytes(new Uint8Array(await file.arrayBuffer()), file.name || 'picture.png', mode);
  const first = await stage('check');
  if (!first.needsOriginal) return first;
  if (!ask('Yapyard could not remove private details from this photo. The original may include your location, date and camera details.\n\nSend the original file “' + file.name + '”?'))
    throw Error('Photo skipped. Private details could not be removed.');
  return stage('original');
}

export function warningText(kind) {
  if (kind === 'program-content') return 'This file looks like a program, even if its name suggests otherwise.';
  if (kind === 'archive') return 'This archive may contain programs.';
  if (kind === 'active-document') return 'This document may contain active content.';
  return 'This file can run commands or install software.';
}
export function allowAttachment(file, ask = message => window.confirm(message)) {
  return !file.warning || ask(warningText(file.warning) + '\nOnly continue if you expected this file and trust the sender.\n\nContinue with “' + file.n + '”?');
}
