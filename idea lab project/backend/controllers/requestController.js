const MaterialRequest = require('../models/MaterialRequest');
const Material = require('../models/Material');
const Notification = require('../models/Notification');
const nodemailer = require('nodemailer');
const dotenv = require('dotenv');
dotenv.config();

// Email helper
const sendNotification = async ({ to, subject, html }) => {
  if (!process.env.EMAIL_USER || process.env.EMAIL_USER === 'your_email@gmail.com') return;
  try {
    const transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port: process.env.EMAIL_PORT,
      secure: false,
      auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS }
    });
    await transporter.sendMail({ from: process.env.EMAIL_FROM, to, subject, html });
  } catch (e) {
    console.error('Email error:', e.message);
  }
};

// POST /api/requests — Public (no auth)
exports.createRequest = async (req, res) => {
  const { studentName, rollNumber, branch, projectTitle, projectDescription, materials, expectedReturnDate } = req.body;

  if (!studentName || !rollNumber || !branch || !projectTitle || !projectDescription || !materials?.length || !expectedReturnDate)
    return res.status(400).json({ message: 'All fields are required' });

  if (!/^\d{2}[Rr]\d{2}[Aa][A-Za-z0-9]{4}$/.test(rollNumber.trim()))
    return res.status(400).json({ message: 'Roll number must match pattern (e.g. 24R11A6728)' });

  try {
    // Validate quantities against stock
    for (const item of materials) {
      if (item.isCustom) continue; // Skip stock validation for custom materials
      const mat = await Material.findById(item.materialId);
      if (!mat) return res.status(400).json({ message: `Material not found: ${item.materialName}` });
      if (item.quantity > mat.availableQuantity)
        return res.status(400).json({
          message: `Requested quantity for "${mat.name}" (${item.quantity}) exceeds available stock (${mat.availableQuantity})`
        });
    }

    const request = await MaterialRequest.create({
      studentName, rollNumber, branch, projectTitle, projectDescription,
      materials: materials.map(m => ({
        materialId: m.isCustom ? null : m.materialId,
        materialName: m.materialName,
        quantity: m.quantity,
        isCustom: !!m.isCustom
      })),
      expectedReturnDate
    });

    // Send email notifications
    const emailHtml = `
      <h2>New Material Request — Idea Lab</h2>
      <p><strong>Student:</strong> ${studentName} (${rollNumber})</p>
      <p><strong>Branch:</strong> ${branch}</p>
      <p><strong>Project Title:</strong> ${projectTitle}</p>
      <p><strong>Project Description:</strong> ${projectDescription}</p>
      <p><strong>Materials:</strong> ${materials.map(m => `${m.materialName} x${m.quantity}`).join(', ')}</p>
      <p><strong>Expected Return:</strong> ${new Date(expectedReturnDate).toLocaleDateString()}</p>
    `;
    await sendNotification({
      to: [process.env.COORDINATOR_EMAIL, process.env.INCHARGE_EMAIL].filter(Boolean).join(','),
      subject: `New Idea Lab Request from ${studentName}`,
      html: emailHtml
    });

    // Log Activity
    await Notification.create({
      title: 'New Material Request',
      message: `${studentName} requested ${materials.length} item(s) for "${projectTitle}"`,
      type: 'info',
      action: 'REQUEST_CREATED',
      sender: studentName,
      recipientRole: 'coordinator',
      relatedId: request._id,
      relatedModel: 'MaterialRequest',
      metadata: { rollNumber, branch, itemsCount: materials.length }
    });

    res.status(201).json(request);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// GET /api/requests — Auth required
exports.getRequests = async (req, res) => {
  try {
    const { status, search } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (search) {
      filter.$or = [
        { studentName: { $regex: search, $options: 'i' } },
        { rollNumber: { $regex: search, $options: 'i' } }
      ];
    }
    const requests = await MaterialRequest.find(filter).sort({ createdAt: -1 });
    res.json(requests);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// PUT /api/requests/:id/coordinator-action — Coordinator only
exports.coordinatorAction = async (req, res) => {
  const { action, message } = req.body; // action: 'approve' | 'reject'
  try {
    const request = await MaterialRequest.findById(req.params.id);
    if (!request) return res.status(404).json({ message: 'Request not found' });
    if (request.status !== 'pending_coordinator')
      return res.status(400).json({ message: 'Request is not pending coordinator approval' });

    request.status = action === 'approve' ? 'approved_by_coordinator' : 'rejected_by_coordinator';
    if (message) request.coordinatorMessage = message;
    await request.save();

    // Log Activity
    await Notification.create({
      title: action === 'approve' ? 'Coordinator Approved Request' : 'Coordinator Rejected Request',
      message: `Coordinator ${action}ed the request by ${request.studentName}`,
      type: action === 'approve' ? 'success' : 'warning',
      action: action === 'approve' ? 'APPROVED_BY_COORD' : 'REJECTED_BY_COORD',
      sender: 'Coordinator',
      recipientRole: 'incharge',
      relatedId: request._id,
      relatedModel: 'MaterialRequest',
      metadata: { message }
    });

    res.json(request);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// PUT /api/requests/:id/incharge-action — Lab Incharge only
exports.inchargeAction = async (req, res) => {
  const { action, message } = req.body; // action: 'approve' | 'reject'
  try {
    const request = await MaterialRequest.findById(req.params.id);
    if (!request) return res.status(404).json({ message: 'Request not found' });
    if (request.status !== 'approved_by_coordinator')
      return res.status(400).json({ message: 'Request must be approved by coordinator first' });

    if (action === 'approve') {
      request.status = 'approved';
      request.issueDate = new Date();
      // Decrease stock
      for (const item of request.materials) {
        if (item.isCustom) continue;
        await Material.findByIdAndUpdate(item.materialId, {
          $inc: { availableQuantity: -item.quantity }
        });
      }
    } else {
      request.status = 'rejected';
    }
    if (message) request.inchargeMessage = message;
    await request.save();

    // Log Activity
    await Notification.create({
      title: action === 'approve' ? 'Materials Issued' : 'Request Rejected by Incharge',
      message: action === 'approve' 
        ? `Materials issued to ${request.studentName}` 
        : `Request by ${request.studentName} was rejected by Lab Incharge`,
      type: action === 'approve' ? 'success' : 'error',
      action: action === 'approve' ? 'ISSUED' : 'REJECTED_BY_INCHARGE',
      sender: 'Lab Incharge',
      recipientRole: 'student',
      relatedId: request._id,
      relatedModel: 'MaterialRequest',
      metadata: { message, itemsCount: request.materials.length }
    });

    res.json(request);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// PUT /api/requests/:id/return — Lab Incharge only
exports.returnMaterial = async (req, res) => {
  try {
    const request = await MaterialRequest.findById(req.params.id);
    if (!request) return res.status(404).json({ message: 'Request not found' });
    if (request.status !== 'approved')
      return res.status(400).json({ message: 'Only approved/issued materials can be returned' });

    request.status = 'returned';
    request.returnDate = new Date();
    // Increase stock
    for (const item of request.materials) {
      if (item.isCustom) continue;
      await Material.findByIdAndUpdate(item.materialId, {
        $inc: { availableQuantity: item.quantity }
      });
    }
    await request.save();

    // Log Activity
    await Notification.create({
      title: 'Materials Returned',
      message: `Materials from ${request.studentName} have been returned and stock updated`,
      type: 'success',
      action: 'RETURNED',
      sender: 'Lab Incharge',
      recipientRole: 'coordinator',
      relatedId: request._id,
      relatedModel: 'MaterialRequest',
      metadata: { returnDate: request.returnDate }
    });

    res.json(request);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// GET /api/requests/stats — Auth required
exports.getStats = async (req, res) => {
  try {
    const [pending, approved_coord, approved, rejected_coord, rejected, returned] = await Promise.all([
      MaterialRequest.countDocuments({ status: 'pending_coordinator' }),
      MaterialRequest.countDocuments({ status: 'approved_by_coordinator' }),
      MaterialRequest.countDocuments({ status: 'approved' }),
      MaterialRequest.countDocuments({ status: 'rejected_by_coordinator' }),
      MaterialRequest.countDocuments({ status: 'rejected' }),
      MaterialRequest.countDocuments({ status: 'returned' })
    ]);
    res.json({ pending, approved_coord, approved, rejected_coord, rejected, returned });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};
