// Le PDF utilise uniquement les informations disponibles du portfolio.
export async function downloadCv(profile, skills, education) {
  const { jsPDF } = await import('jspdf');
  const pdf = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
  const width = pdf.internal.pageSize.getWidth();
  const height = pdf.internal.pageSize.getHeight();
  const margin = 20;
  const textWidth = width - 2 * margin;
  let y = 23;

  const ensure = (space) => {
    if (y + space > height - 20) { pdf.addPage(); y = 22; }
  };
  const paragraph = (value, options = {}) => {
    if (!value) return;
    pdf.setFont('helvetica', options.bold ? 'bold' : 'normal');
    pdf.setFontSize(options.size || 10.5);
    pdf.setTextColor(...(options.color || [54, 66, 89]));
    const lines = pdf.splitTextToSize(String(value), textWidth);
    for (const line of lines) {
      ensure(7);
      pdf.text(line, margin, y);
      y += options.lineHeight || 6;
    }
    y += options.gap ?? 2;
  };
  const heading = (value) => {
    ensure(18);
    y += 4;
    pdf.setFont('helvetica', 'bold');
    pdf.setFontSize(9);
    pdf.setTextColor(49, 91, 220);
    pdf.text(value.toLocaleUpperCase('fr'), margin, y);
    y += 3;
    pdf.setDrawColor(224, 230, 242);
    pdf.line(margin, y, width - margin, y);
    y += 7;
  };

  pdf.setFillColor(49, 91, 220);
  pdf.rect(0, 0, width, 5, 'F');
  paragraph('CURRICULUM VITAE', { size: 8, bold: true, color: [49, 91, 220], gap: 2 });
  paragraph(profile?.full_name || 'MALAN ABOYA FRÉDÉRIC', { size: 21, bold: true, color: [19, 30, 56], lineHeight: 9, gap: 2 });
  if (profile?.title) paragraph(profile.title, { size: 12, bold: true, color: [49, 91, 220] });
  const contact = [profile?.email, profile?.phone, profile?.location].filter(Boolean).join('   |   ');
  paragraph(contact, { size: 9.5 });
  for (const [label, link] of [['Site', profile?.website], ['GitHub', profile?.github_url], ['LinkedIn', profile?.linkedin_url]]) {
    if (link) paragraph(`${label} : ${link}`, { size: 9, gap: 0 });
  }

  if (profile?.bio) {
    heading('Présentation');
    paragraph(profile.bio);
  }
  if (skills.length) {
    heading('Compétences');
    const groups = new Map();
    for (const skill of skills) {
      const label = ({ Frontend: 'Frontend', Backend: 'Backend', Database: 'Base de données', Tools: 'Outils' })[skill.category] || skill.category || 'Autres';
      groups.set(label, [...(groups.get(label) || []), skill.name]);
    }
    for (const [label, names] of groups) paragraph(`${label} : ${names.join(' · ')}`);
  }
  if (education.length) {
    heading('Formation');
    for (const item of education) {
      const dates = item.start_year || item.end_year ? ` (${item.start_year || '…'} - ${item.end_year || 'présent'})` : '';
      paragraph(`${item.degree} — ${item.school}${dates}`, { bold: true });
      if (item.description) paragraph(item.description);
    }
  }
  for (let page = 1; page <= pdf.getNumberOfPages(); page += 1) {
    pdf.setPage(page);
    pdf.setFontSize(8);
    pdf.setFont('helvetica', 'normal');
    pdf.setTextColor(125, 136, 156);
    pdf.text(`${profile?.full_name || 'MALAN ABOYA FRÉDÉRIC'}  ·  ${page}/${pdf.getNumberOfPages()}`, margin, height - 10);
  }
  pdf.save('CV-MALAN-ABOYA-FREDERIC.pdf');
}
