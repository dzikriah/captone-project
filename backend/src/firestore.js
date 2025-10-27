/**
 * firestore.js (UPDATED for Batch 3)
 * 
 * Changelog:
 * - Added evaluations collection reference
 * - Added sessionSummaries collection reference
 * - Added voiceInteractions collection reference
 * - Enhanced initialization and error handling
 * 
 * Firestore configuration and initialization
 */

const admin = require('firebase-admin');

// Initialize Firebase Admin
if (!admin.apps.length) {
  // Check if running in Google Cloud environment
  if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    // Use service account credentials
    const serviceAccount = require(process.env.GOOGLE_APPLICATION_CREDENTIALS);
    
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      projectId: process.env.GCP_PROJECT_ID
    });
  } else {
    // Use default credentials (for Cloud Run, etc.)
    admin.initializeApp({
      projectId: process.env.GCP_PROJECT_ID
    });
  }
  
  console.log('Firebase Admin initialized successfully');
}

// Get Firestore instance
const db = admin.firestore();

// Configure Firestore settings
db.settings({
  ignoreUndefinedProperties: true,
  timestampsInSnapshots: true
});

/**
 * Collection References
 * Provides easy access to all collections used in the system
 */
const collections = {
  // Core chat collections
  messages: db.collection('messages'),
  sessions: db.collection('sessions'),
  users: db.collection('users'),
  
  // Batch 3 new collections
  evaluations: db.collection('evaluations'),
  sessionSummaries: db.collection('sessionSummaries'),
  voiceInteractions: db.collection('voiceInteractions'),
  
  // Knowledge base
  documents: db.collection('documents'),
  
  // System
  systemLogs: db.collection('systemLogs'),
  analytics: db.collection('analytics')
};

/**
 * Helper function to create a new document with auto-generated ID
 */
const createDocument = async (collectionName, data) => {
  try {
    const docRef = db.collection(collectionName).doc();
    
    await docRef.set({
      ...data,
      createdAt: admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });

    return {
      id: docRef.id,
      ...data
    };
  } catch (error) {
    console.error(`Error creating document in ${collectionName}:`, error);
    throw error;
  }
};

/**
 * Helper function to update a document
 */
const updateDocument = async (collectionName, docId, data) => {
  try {
    const docRef = db.collection(collectionName).doc(docId);
    
    await docRef.update({
      ...data,
      updatedAt: admin.firestore.FieldValue.serverTimestamp()
    });

    return { id: docId, ...data };
  } catch (error) {
    console.error(`Error updating document in ${collectionName}:`, error);
    throw error;
  }
};

/**
 * Helper function to delete a document
 */
const deleteDocument = async (collectionName, docId) => {
  try {
    await db.collection(collectionName).doc(docId).delete();
    return { success: true, id: docId };
  } catch (error) {
    console.error(`Error deleting document from ${collectionName}:`, error);
    throw error;
  }
};

/**
 * Helper function to get a document by ID
 */
const getDocument = async (collectionName, docId) => {
  try {
    const doc = await db.collection(collectionName).doc(docId).get();
    
    if (!doc.exists) {
      return null;
    }

    return {
      id: doc.id,
      ...doc.data()
    };
  } catch (error) {
    console.error(`Error getting document from ${collectionName}:`, error);
    throw error;
  }
};

/**
 * Helper function to query documents
 */
const queryDocuments = async (collectionName, filters = [], orderBy = null, limit = 100) => {
  try {
    let query = db.collection(collectionName);

    // Apply filters
    filters.forEach(filter => {
      query = query.where(filter.field, filter.operator, filter.value);
    });

    // Apply ordering
    if (orderBy) {
      query = query.orderBy(orderBy.field, orderBy.direction || 'asc');
    }

    // Apply limit
    query = query.limit(limit);

    const snapshot = await query.get();
    
    const documents = [];
    snapshot.forEach(doc => {
      documents.push({
        id: doc.id,
        ...doc.data()
      });
    });

    return documents;
  } catch (error) {
    console.error(`Error querying documents from ${collectionName}:`, error);
    throw error;
  }
};

/**
 * Batch operations helper
 */
const batchWrite = async (operations) => {
  try {
    const batch = db.batch();
    
    operations.forEach(op => {
      const docRef = db.collection(op.collection).doc(op.id || db.collection(op.collection).doc().id);
      
      switch (op.type) {
        case 'set':
          batch.set(docRef, {
            ...op.data,
            createdAt: admin.firestore.FieldValue.serverTimestamp()
          });
          break;
        case 'update':
          batch.update(docRef, {
            ...op.data,
            updatedAt: admin.firestore.FieldValue.serverTimestamp()
          });
          break;
        case 'delete':
          batch.delete(docRef);
          break;
      }
    });

    await batch.commit();
    return { success: true, count: operations.length };
  } catch (error) {
    console.error('Error in batch write:', error);
    throw error;
  }
};

/**
 * Initialize required collections and indexes
 * Call this during application startup
 */
const initializeCollections = async () => {
  try {
    console.log('Initializing Firestore collections...');

    // Check if collections exist by trying to read from them
    const collectionsToCheck = Object.keys(collections);
    
    for (const collectionName of collectionsToCheck) {
      try {
        await db.collection(collectionName).limit(1).get();
        console.log(`✓ Collection '${collectionName}' is accessible`);
      } catch (error) {
        console.log(`⚠ Collection '${collectionName}' may not exist yet (will be created on first write)`);
      }
    }

    console.log('Firestore collections initialization complete');
    
    return { success: true };
  } catch (error) {
    console.error('Error initializing collections:', error);
    return { success: false, error: error.message };
  }
};

/**
 * Clean up old data (optional maintenance function)
 */
const cleanupOldData = async (collectionName, daysToKeep = 30) => {
  try {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);

    const snapshot = await db.collection(collectionName)
      .where('createdAt', '<', cutoffDate)
      .get();

    const batch = db.batch();
    snapshot.docs.forEach(doc => {
      batch.delete(doc.ref);
    });

    await batch.commit();

    console.log(`Cleaned up ${snapshot.size} old documents from ${collectionName}`);
    return { success: true, count: snapshot.size };
  } catch (error) {
    console.error(`Error cleaning up ${collectionName}:`, error);
    throw error;
  }
};

/**
 * Get collection statistics
 */
const getCollectionStats = async (collectionName) => {
  try {
    const snapshot = await db.collection(collectionName).get();
    
    return {
      collectionName,
      documentCount: snapshot.size,
      exists: !snapshot.empty
    };
  } catch (error) {
    console.error(`Error getting stats for ${collectionName}:`, error);
    return {
      collectionName,
      documentCount: 0,
      exists: false,
      error: error.message
    };
  }
};

/**
 * Export Firestore instance and helpers
 */
module.exports = db;

// Export additional helpers
module.exports.collections = collections;
module.exports.createDocument = createDocument;
module.exports.updateDocument = updateDocument;
module.exports.deleteDocument = deleteDocument;
module.exports.getDocument = getDocument;
module.exports.queryDocuments = queryDocuments;
module.exports.batchWrite = batchWrite;
module.exports.initializeCollections = initializeCollections;
module.exports.cleanupOldData = cleanupOldData;
module.exports.getCollectionStats = getCollectionStats;
module.exports.FieldValue = admin.firestore.FieldValue;
module.exports.Timestamp = admin.firestore.Timestamp;

// Log initialization
console.log('Firestore module loaded with collections:', Object.keys(collections));
