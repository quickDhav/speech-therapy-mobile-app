import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { ClinicalCase, ProgressReport } from '../types/clinical';

export const exportService = {
  generateReportHtml(clinicalCase: ClinicalCase, report: ProgressReport): string {
    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>Clinical Progress Report - ${clinicalCase.caseNumber}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 28px; color: #0f172a; line-height: 1.5; }
            .header { border-bottom: 2px solid #0f4c5c; padding-bottom: 12px; margin-bottom: 20px; }
            .institute { font-size: 11px; text-transform: uppercase; color: #0f4c5c; font-weight: 800; letter-spacing: 0.5px; }
            h1 { margin: 4px 0 0; font-size: 20px; color: #0f4c5c; }
            .grid { display: flex; flex-wrap: wrap; margin-bottom: 20px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; }
            .grid-item { width: 50%; box-sizing: border-box; padding: 4px 0; font-size: 13px; }
            .label { font-weight: bold; color: #475569; }
            .section { margin-bottom: 16px; }
            .section-title { font-size: 14px; font-weight: 700; color: #0f4c5c; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; margin-bottom: 8px; }
            .rating-box { background: #d1fae5; border: 1px solid #6ee7b7; border-radius: 8px; padding: 12px; margin-top: 16px; }
            .rating-title { font-weight: 800; color: #065f46; font-size: 15px; margin-bottom: 6px; }
            .footer { margin-top: 36px; padding-top: 12px; border-top: 1px dashed #cbd5e1; display: flex; justify-content: space-between; font-size: 12px; color: #64748b; }
          </style>
        </head>
        <body>
          <div class="header">
            <div class="institute">Ali Yavar Jung National Institute of Speech and Hearing Disabilities (Divyangjan)</div>
            <h1>Speech-Language Therapy Clinical Progress Report</h1>
          </div>

          <div class="grid">
            <div class="grid-item"><span class="label">Patient Name:</span> ${clinicalCase.patientName}</div>
            <div class="grid-item"><span class="label">Case No:</span> ${clinicalCase.caseNumber}</div>
            <div class="grid-item"><span class="label">Age / Gender:</span> ${clinicalCase.age} yrs / ${clinicalCase.gender}</div>
            <div class="grid-item"><span class="label">Severity:</span> ${clinicalCase.severity}</div>
            <div class="grid-item"><span class="label">Diagnosis:</span> ${clinicalCase.diagnosis}</div>
            <div class="grid-item"><span class="label">Sessions Completed:</span> ${clinicalCase.totalSessionsCompleted}</div>
            <div class="grid-item"><span class="label">Student Clinician:</span> ${clinicalCase.therapistName}</div>
            <div class="grid-item"><span class="label">Clinical Supervisor:</span> ${clinicalCase.supervisorName}</div>
          </div>

          <div class="section">
            <div class="section-title">Clinical Progression Summary (Post-${report.afterSessionCount} Sessions)</div>
            <p>${report.summary}</p>
          </div>

          <div class="section">
            <div class="section-title">Goal-wise Outcomes & Measured Accuracy</div>
            <p>${report.goalOutcomes}</p>
          </div>

          <div class="section">
            <div class="section-title">Recommendations for Carryover</div>
            <p>${report.recommendations || 'Continue prescribed therapy protocol.'}</p>
          </div>

          ${report.evaluationStatus === 'evaluated' ? `
            <div class="rating-box">
              <div class="rating-title">Supervisor Clinical Evaluation & Rating (${report.clinicalRating}/5)</div>
              <p><strong>Remarks:</strong> ${report.supervisorEvaluation}</p>
              ${report.ratingBreakdown ? `
                <div style="font-size: 12px; margin-top: 6px; color: #065f46;">
                  Planning: ${report.ratingBreakdown.planning}/5 | Execution: ${report.ratingBreakdown.execution}/5 | Documentation: ${report.ratingBreakdown.documentation}/5 | Rapport: ${report.ratingBreakdown.rapport}/5
                </div>
              ` : ''}
              <p style="margin-top: 6px; font-size: 12px;"><strong>Outcome Decision:</strong> ${report.outcomeDecision?.toUpperCase()}</p>
            </div>
          ` : '<p style="color: #94a3b8; font-style: italic;">Evaluation pending supervisor review.</p>'}

          <div class="footer">
            <div>Submitted: ${new Date(report.submittedAt).toLocaleDateString()}</div>
            <div>Evaluated By: ${report.evaluatedBy || 'Pending'}</div>
          </div>
        </body>
      </html>
    `;
  },

  async exportAndSharePdf(clinicalCase: ClinicalCase, report: ProgressReport): Promise<void> {
    const html = this.generateReportHtml(clinicalCase, report);
    const { uri } = await Print.printToFileAsync({ html });
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(uri, {
        UTI: '.pdf',
        mimeType: 'application/pdf',
        dialogTitle: `Share Clinical Report - ${clinicalCase.patientName}`,
      });
    }
  },
};
