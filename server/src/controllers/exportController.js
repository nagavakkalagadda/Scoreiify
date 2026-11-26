import PDFDocument from 'pdfkit';
import prisma from '../prisma/client.js';

export async function exportMatchPDF(req, res) {
  try {
    const { matchCode } = req.params;
    const match = await prisma.match.findUnique({
      where: { matchCode: matchCode.toUpperCase() },
      include: {
        inningsRecords: true,
        battingRecords: { orderBy: { battingOrder: 'asc' } },
        bowlingRecords: { orderBy: { bowlingOrder: 'asc' } }
      }
    });

    if (!match) return res.status(404).json({ error: 'Match not found' });

    const doc = new PDFDocument({ margin: 40, size: 'A4' });

    // Set HTTP headers for file download
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=Scoreify-Scorecard-${match.matchCode}.pdf`);

    doc.pipe(res);

    // Colors
    const primaryColor = '#008556';
    const darkColor = '#101418';
    const grayColor = '#4A5568';

    // Header / Branding
    doc.fillColor(primaryColor).fontSize(24).font('Helvetica-Bold').text('SCOREIFY 2.0', { align: 'center' });
    doc.fillColor(grayColor).fontSize(10).font('Helvetica').text('Official Cricket Match Scorecard & Performance Record', { align: 'center' });
    doc.moveDown(1);

    // Match Details Box
    doc.rect(40, doc.y, 515, 75).fillAndStroke('#F7FAFC', '#E2E8F0');
    const startY = doc.y + 10;

    doc.fillColor(darkColor).fontSize(14).font('Helvetica-Bold')
      .text(`${match.teamAName} vs ${match.teamBName}`, 55, startY);
    
    doc.fontSize(9).font('Helvetica')
      .fillColor(grayColor)
      .text(`Match ID: ${match.matchCode}  |  Format: ${match.format} (${match.totalOvers} Overs)  |  Venue: ${match.venue || 'Stadium'}`, 55, startY + 20)
      .text(`Toss: ${match.tossWinner || match.teamAName} opted to ${match.tossDecision || 'BAT'}`, 55, startY + 35)
      .fillColor(primaryColor).font('Helvetica-Bold')
      .text(`Status: ${match.status} ${match.resultSummary ? `— ${match.resultSummary}` : ''}`, 55, startY + 50);

    doc.y = startY + 75;
    doc.moveDown(1.5);

    // Innings 1 Batting
    doc.fillColor(darkColor).fontSize(12).font('Helvetica-Bold').text(`1st Innings: ${match.teamAName} Batting Card`);
    doc.moveDown(0.5);

    // Table Header
    const colX = [40, 200, 260, 310, 360, 420, 480];
    doc.fontSize(9).font('Helvetica-Bold').fillColor('#2D3748');
    doc.text('Batsman', colX[0], doc.y, { width: 150 });
    doc.text('Dismissal', colX[1], doc.y, { width: 60 });
    doc.text('R', colX[2], doc.y);
    doc.text('B', colX[3], doc.y);
    doc.text('4s', colX[4], doc.y);
    doc.text('6s', colX[5], doc.y);
    doc.text('SR', colX[6], doc.y);
    doc.moveDown(0.5);
    doc.strokeColor('#CBD5E0').moveTo(40, doc.y).lineTo(555, doc.y).stroke();
    doc.moveDown(0.5);

    // Batting rows
    const innings1Batters = match.battingRecords.filter(b => b.inningsNumber === 1);
    doc.font('Helvetica').fontSize(9).fillColor(darkColor);

    if (innings1Batters.length === 0) {
      doc.text('No batting records available for 1st innings.');
      doc.moveDown(0.5);
    } else {
      innings1Batters.forEach(b => {
        const y = doc.y;
        doc.text(b.playerName, colX[0], y, { width: 155 });
        doc.text(b.howOut || 'not out', colX[1], y, { width: 55 });
        doc.text(`${b.runs}`, colX[2], y);
        doc.text(`${b.balls}`, colX[3], y);
        doc.text(`${b.fours}`, colX[4], y);
        doc.text(`${b.sixes}`, colX[5], y);
        doc.text(`${b.strikeRate.toFixed(1)}`, colX[6], y);
        doc.moveDown(0.5);
      });
    }

    doc.moveDown(1);

    // Innings 2 Batting
    doc.fillColor(darkColor).fontSize(12).font('Helvetica-Bold').text(`2nd Innings: ${match.teamBName} Batting Card`);
    doc.moveDown(0.5);

    const innings2Batters = match.battingRecords.filter(b => b.inningsNumber === 2);
    if (innings2Batters.length === 0) {
      doc.font('Helvetica').fontSize(9).text('2nd innings has not commenced or no dismissals recorded.');
    } else {
      innings2Batters.forEach(b => {
        const y = doc.y;
        doc.text(b.playerName, colX[0], y, { width: 155 });
        doc.text(b.howOut || 'not out', colX[1], y, { width: 55 });
        doc.text(`${b.runs}`, colX[2], y);
        doc.text(`${b.balls}`, colX[3], y);
        doc.text(`${b.fours}`, colX[4], y);
        doc.text(`${b.sixes}`, colX[5], y);
        doc.text(`${b.strikeRate.toFixed(1)}`, colX[6], y);
        doc.moveDown(0.5);
      });
    }

    doc.moveDown(1.5);

    // Bowling Summary
    doc.fillColor(darkColor).fontSize(12).font('Helvetica-Bold').text('Bowling Performance Summary');
    doc.moveDown(0.5);

    const bowlColX = [40, 220, 290, 360, 430, 490];
    doc.fontSize(9).font('Helvetica-Bold').fillColor('#2D3748');
    doc.text('Bowler', bowlColX[0], doc.y);
    doc.text('Overs', bowlColX[1], doc.y);
    doc.text('M', bowlColX[2], doc.y);
    doc.text('R', bowlColX[3], doc.y);
    doc.text('W', bowlColX[4], doc.y);
    doc.text('Econ', bowlColX[5], doc.y);
    doc.moveDown(0.5);
    doc.strokeColor('#CBD5E0').moveTo(40, doc.y).lineTo(555, doc.y).stroke();
    doc.moveDown(0.5);

    doc.font('Helvetica').fontSize(9).fillColor(darkColor);
    match.bowlingRecords.forEach(b => {
      const y = doc.y;
      const oversStr = `${Math.floor(b.legalBalls / 6)}.${b.legalBalls % 6}`;
      doc.text(b.playerName, bowlColX[0], y, { width: 175 });
      doc.text(oversStr, bowlColX[1], y);
      doc.text(`${b.maidens}`, bowlColX[2], y);
      doc.text(`${b.runsConceded}`, bowlColX[3], y);
      doc.text(`${b.wickets}`, bowlColX[4], y);
      doc.text(`${b.economy.toFixed(2)}`, bowlColX[5], y);
      doc.moveDown(0.5);
    });

    // Footer
    doc.moveDown(2);
    doc.fontSize(8).fillColor(grayColor).text(`Generated by SCOREIFY 2.0 on ${new Date().toLocaleString()} | Verified Digital Cricket Record`, { align: 'center' });

    doc.end();
  } catch (error) {
    console.error('PDF export error:', error);
    return res.status(500).json({ error: 'Failed to generate PDF' });
  }
}
