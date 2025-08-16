import * as admin from 'firebase-admin';
import * as functions from 'firebase-functions';

// Initialize Admin SDK
try { admin.initializeApp(); } catch (e) {}

// Set custom claim 'role=admin' on first sign-in if invited
export const setAdminClaimOnSignUp = functions.auth.user().onCreate(async (user) => {
  const email = user.email;
  if (!email) return;

  const db = admin.firestore();
  const invitesSnap = await db.collection('invites')
    .where('email', '==', email)
    .where('role', '==', 'admin')
    .limit(1)
    .get();

  if (invitesSnap.empty) return;

  // Set custom claim
  await admin.auth().setCustomUserClaims(user.uid, { role: 'admin' });

  // Mark invite accepted
  const inviteRef = invitesSnap.docs[0].ref;
  await inviteRef.update({ accepted: true, acceptedAt: admin.firestore.FieldValue.serverTimestamp() });
});
