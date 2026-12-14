
/*
 * TutorBee - IndexedDB Database
 * --------------------------------
 * This file manages local browser storage.
 * It replaces the old SQLite database.
 *
 * IMPORTANT:
 * This is for a school-project prototype.
 * It is not secure production authentication.
 */

const TutorBeeDB = (() => {
    const DATABASE_NAME = "TutorBeeDatabase";
    const DATABASE_VERSION = 1;

    let database = null;

    // Open the database and create its object stores.
    function openDatabase() {
        return new Promise((resolve, reject) => {
            if (database) {
                resolve(database);
                return;
            }

            const request = indexedDB.open(
                DATABASE_NAME,
                DATABASE_VERSION
            );

            request.onupgradeneeded = (event) => {
                const db = event.target.result;

                // User accounts
                if (!db.objectStoreNames.contains("users")) {
                    const users = db.createObjectStore("users", {
                        keyPath: "id",
                        autoIncrement: true
                    });

                    users.createIndex("email", "email", {
                        unique: true
                    });
                }

                // Tutor profiles
                if (!db.objectStoreNames.contains("tutors")) {
                    const tutors = db.createObjectStore("tutors", {
                        keyPath: "id",
                        autoIncrement: true
                    });

                    tutors.createIndex("userId", "userId", {
                        unique: true
                    });

                    tutors.createIndex("subject", "subject", {
                        unique: false
                    });
                }

                // Student favorites
                if (!db.objectStoreNames.contains("favorites")) {
                    const favorites = db.createObjectStore("favorites", {
                        keyPath: "id",
                        autoIncrement: true
                    });

                    favorites.createIndex("studentId", "studentId");
                    favorites.createIndex("tutorId", "tutorId");
                }

                // Tutoring sessions
                if (!db.objectStoreNames.contains("sessions")) {
                    const sessions = db.createObjectStore("sessions", {
                        keyPath: "id",
                        autoIncrement: true
                    });

                    sessions.createIndex("studentId", "studentId");
                    sessions.createIndex("tutorId", "tutorId");
                }

                // Reviews
                if (!db.objectStoreNames.contains("reviews")) {
                    const reviews = db.createObjectStore("reviews", {
                        keyPath: "id",
                        autoIncrement: true
                    });

                    reviews.createIndex("tutorId", "tutorId");
                }
            };

            request.onsuccess = () => {
                database = request.result;
                resolve(database);
            };

            request.onerror = () => {
                reject(request.error);
            };
        });
    }

    // Add a record to an object store.
    async function add(storeName, record) {
        const db = await openDatabase();

        return new Promise((resolve, reject) => {
            const transaction = db.transaction(storeName, "readwrite");
            const store = transaction.objectStore(storeName);
            const request = store.add(record);

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    // Get every record from an object store.
    async function getAll(storeName) {
        const db = await openDatabase();

        return new Promise((resolve, reject) => {
            const transaction = db.transaction(storeName, "readonly");
            const request = transaction.objectStore(storeName).getAll();

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    // Get one record by its ID.
    async function get(storeName, id) {
        const db = await openDatabase();

        return new Promise((resolve, reject) => {
            const transaction = db.transaction(storeName, "readonly");
            const request = transaction.objectStore(storeName).get(id);

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    // Find a record using an index.
    async function getByIndex(storeName, indexName, value) {
        const db = await openDatabase();

        return new Promise((resolve, reject) => {
            const transaction = db.transaction(storeName, "readonly");
            const store = transaction.objectStore(storeName);
            const request = store.index(indexName).getAll(value);

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    // Update an existing record.
    async function update(storeName, record) {
        const db = await openDatabase();

        return new Promise((resolve, reject) => {
            const transaction = db.transaction(storeName, "readwrite");
            const request = transaction.objectStore(storeName).put(record);

            request.onsuccess = () => resolve(request.result);
            request.onerror = () => reject(request.error);
        });
    }

    // Delete a record by ID.
    async function remove(storeName, id) {
        const db = await openDatabase();

        return new Promise((resolve, reject) => {
            const transaction = db.transaction(storeName, "readwrite");
            const request = transaction.objectStore(storeName).delete(id);

            request.onsuccess = () => resolve();
            request.onerror = () => reject(request.error);
        });
    }

    return {
        openDatabase,
        add,
        getAll,
        get,
        getByIndex,
        update,
        remove
    };
})();
