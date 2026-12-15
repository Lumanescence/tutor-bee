/*
 * TUTOR BEE - INDEXEDDB DATABASE
 * Browser-only storage for the TutorBee school-project prototype.
 *
 * Important: IndexedDB is NOT secure authentication or a shared server.
 * Data stays in this browser profile and can be inspected or changed.
 * Use fictional demo credentials only. Never enter real passwords or
 * sensitive personal information.
 */

"use strict";

const TutorBeeDB = (() => {
  const DB_NAME = "TutorBeeLocalDemoV2";
  const DB_VERSION = 1;
  let dbPromise;

  const demoTutors = [
    {
      id: "maya", name: "Maya Johnson",
      email: "maya@tutorbee.demo", username: "maya_tutor",
      subjects: ["Math", "Algebra", "Geometry"],
      grade: "10th grade", format: ["Online", "In person"],
      availability: "After school",
      bio: "I enjoy making math feel less intimidating. We will work through examples together and build confidence.",
      color: "avatar-yellow", rating: 4.9, reviewCount: 12
    },
    {
      id: "jordan", name: "Jordan Kim",
      email: "jordan@tutorbee.demo", username: "jordan_tutor",
      subjects: ["Science", "Biology", "Chemistry"],
      grade: "11th grade", format: ["Online"],
      availability: "Weekends",
      bio: "Science is all about asking questions. I use diagrams and practice to make tough topics click.",
      color: "avatar-blue", rating: 5.0, reviewCount: 9
    },
    {
      id: "alex", name: "Alex Rivera",
      email: "alex@tutorbee.demo", username: "alex_tutor",
      subjects: ["English", "Writing", "History"],
      grade: "12th grade", format: ["Online", "In person"],
      availability: "After school",
      bio: "I can help you organize essays, understand readings, and feel more confident sharing your ideas.",
      color: "avatar-purple", rating: 4.8, reviewCount: 7
    },
    {
      id: "sam", name: "Sam Patel",
      email: "sam@tutorbee.demo", username: "sam_tutor",
      subjects: ["Math", "Computer Science"],
      grade: "11th grade", format: ["Online"],
      availability: "Weekends",
      bio: "I help students break problems into smaller steps and learn how to solve them independently.",
      color: "avatar-yellow", rating: 4.9, reviewCount: 8
    },
    {
      id: "riley", name: "Riley Chen",
      email: "riley@tutorbee.demo", username: "riley_tutor",
      subjects: ["Science", "Math"],
      grade: "12th grade", format: ["In person"],
      availability: "After school",
      bio: "Let us make science and math easier with clear explanations and plenty of practice.",
      color: "avatar-blue", rating: 4.7, reviewCount: 6
    },
    {
      id: "avery", name: "Avery Brooks",
      email: "avery@tutorbee.demo", username: "avery_tutor",
      subjects: ["Art", "English"],
      grade: "10th grade", format: ["Online", "In person"],
      availability: "Weekends",
      bio: "I love helping students develop creative ideas and express them clearly.",
      color: "avatar-purple", rating: 4.9, reviewCount: 5
    }
  ];

  function requestResult(request) {
    return new Promise((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  function open() {
    if (dbPromise) return dbPromise;

    dbPromise = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = event => {
        const database = event.target.result;

        if (!database.objectStoreNames.contains("users")) {
          const store = database.createObjectStore("users", { keyPath: "id" });
          store.createIndex("email", "email", { unique: true });
          store.createIndex("username", "username", { unique: true });
        }
        if (!database.objectStoreNames.contains("tutors")) {
          const store = database.createObjectStore("tutors", { keyPath: "id" });
          store.createIndex("userId", "userId", { unique: false });
        }
        if (!database.objectStoreNames.contains("favorites")) {
          const store = database.createObjectStore("favorites", { keyPath: "id" });
          store.createIndex("studentId", "studentId", { unique: false });
        }
        if (!database.objectStoreNames.contains("sessions")) {
          const store = database.createObjectStore("sessions", { keyPath: "id" });
          store.createIndex("studentId", "studentId", { unique: false });
          store.createIndex("tutorId", "tutorId", { unique: false });
        }
        if (!database.objectStoreNames.contains("reviews")) {
          database.createObjectStore("reviews", { keyPath: "id" });
        }
      };

      request.onsuccess = async () => {
        const database = request.result;
        database.onversionchange = () => database.close();
        resolve(database);
      };
      request.onerror = () => reject(request.error);
    });

    return dbPromise;
  }

  async function all(storeName) {
    const database = await open();
    return requestResult(database.transaction(storeName, "readonly")
      .objectStore(storeName).getAll());
  }

  async function get(storeName, key) {
    const database = await open();
    return requestResult(database.transaction(storeName, "readonly")
      .objectStore(storeName).get(key));
  }

  async function add(storeName, value) {
    const database = await open();
    return requestResult(database.transaction(storeName, "readwrite")
      .objectStore(storeName).add(value));
  }

  async function put(storeName, value) {
    const database = await open();
    return requestResult(database.transaction(storeName, "readwrite")
      .objectStore(storeName).put(value));
  }

  async function remove(storeName, key) {
    const database = await open();
    return requestResult(database.transaction(storeName, "readwrite")
      .objectStore(storeName).delete(key));
  }

  async function byIndex(storeName, indexName, value) {
    const database = await open();
    return requestResult(database.transaction(storeName, "readonly")
      .objectStore(storeName).index(indexName).getAll(value));
  }

  async function seed() {
    const tutors = await all("tutors");
    if (tutors.length) return;

    for (const tutor of demoTutors) {
      await put("tutors", { ...tutor, userId: `demo-${tutor.id}` });
    }
  }

  async function initialize() {
    await open();
    await seed();
  }

  return { open, initialize, all, get, add, put, remove, byIndex };
})();
