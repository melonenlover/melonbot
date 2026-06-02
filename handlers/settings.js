import { db } from '../db/index.js';
import { settings, cooldownRoles, userCooldowns } from '../db/schema.js';
import { eq, lt } from 'drizzle-orm';

export const settingsData = new Map();
export const cooldownRolesCache = new Map();
export const userCooldownsCache = new Map();

export async function getSetting(key) {
  try {
    if (!db) {
      return settingsData.get(key) || null;
    }
    const result = await db.select().from(settings).where(eq(settings.key, key)).limit(1);
    const value = result[0]?.value || null;
    settingsData.set(key, value);
    return value;
  } catch (error) {
    console.error(`Fehler beim Abrufen der Einstellung ${key}:`, error);
    return settingsData.get(key) || null;
  }
}

export async function setSetting(key, value) {
  try {
    if (!db) {
      settingsData.set(key, value);
      return true;
    }
    await db.insert(settings)
      .values({ key, value, updatedAt: new Date() })
      .onConflictDoUpdate({
        target: settings.key,
        set: { value, updatedAt: new Date() }
      });
    return true;
  } catch (error) {
    console.error(`Fehler beim Setzen der Einstellung ${key}:`, error);
    settingsData.set(key, value);
    return false;
  }
}

export async function deleteSetting(key) {
  try {
    if (!db) {
      settingsData.delete(key);
      return true;
    }
    await db.delete(settings).where(eq(settings.key, key));
    return true;
  } catch (error) {
    console.error(`Fehler beim Löschen der Einstellung ${key}:`, error);
    settingsData.delete(key);
    return false;
  }
}

export async function addCooldownRole(roleId, durationMinutes) {
  try {
    if (!db) {
      cooldownRolesCache.set(roleId, durationMinutes);
      return true;
    }
    await db.insert(cooldownRoles)
      .values({ 
        roleId, 
        durationMinutes,
        createdAt: new Date(),
        updatedAt: new Date()
      })
      .onConflictDoUpdate({
        target: cooldownRoles.roleId,
        set: { durationMinutes, updatedAt: new Date() }
      });
    cooldownRolesCache.set(roleId, durationMinutes);
    return true;
  } catch (error) {
    console.error(`Fehler beim Hinzufügen der Cooldown-Rolle ${roleId}:`, error);
    cooldownRolesCache.set(roleId, durationMinutes);
    return false;
  }
}

export async function removeCooldownRole(roleId) {
  try {
    if (!db) {
      cooldownRolesCache.delete(roleId);
      return true;
    }
    await db.delete(cooldownRoles).where(eq(cooldownRoles.roleId, roleId));
    cooldownRolesCache.delete(roleId);
    return true;
  } catch (error) {
    console.error(`Fehler beim Entfernen der Cooldown-Rolle ${roleId}:`, error);
    cooldownRolesCache.delete(roleId);
    return false;
  }
}

export async function getCooldownRole(roleId) {
  try {
    if (!db) {
      return cooldownRolesCache.get(roleId) || null;
    }
    const result = await db.select().from(cooldownRoles).where(eq(cooldownRoles.roleId, roleId)).limit(1);
    return result[0]?.durationMinutes || null;
  } catch (error) {
    console.error(`Fehler beim Abrufen der Cooldown-Rolle ${roleId}:`, error);
    return cooldownRolesCache.get(roleId) || null;
  }
}

export async function getAllCooldownRoles() {
  try {
    if (!db) {
      return new Map(cooldownRolesCache);
    }
    const result = await db.select().from(cooldownRoles);
    const rolesMap = new Map();
    result.forEach(role => {
      rolesMap.set(role.roleId, role.durationMinutes);
      cooldownRolesCache.set(role.roleId, role.durationMinutes);
    });
    return rolesMap;
  } catch (error) {
    console.error('Fehler beim Abrufen aller Cooldown-Rollen:', error);
    return new Map(cooldownRolesCache);
  }
}

export async function setUserCooldown(userId, cooldownEnd) {
  try {
    const numericCooldownEnd = Number(cooldownEnd);
    if (!db) {
      userCooldownsCache.set(userId, numericCooldownEnd);
      return true;
    }
    await db.insert(userCooldowns)
      .values({ 
        userId, 
        cooldownEnd: numericCooldownEnd,
        createdAt: new Date()
      })
      .onConflictDoUpdate({
        target: userCooldowns.userId,
        set: { cooldownEnd: numericCooldownEnd, createdAt: new Date() }
      });
    userCooldownsCache.set(userId, numericCooldownEnd);
    return true;
  } catch (error) {
    console.error(`Fehler beim Setzen des User-Cooldowns ${userId}:`, error);
    userCooldownsCache.set(userId, Number(cooldownEnd));
    return false;
  }
}

export async function removeUserCooldown(userId) {
  try {
    if (!db) {
      userCooldownsCache.delete(userId);
      return true;
    }
    await db.delete(userCooldowns).where(eq(userCooldowns.userId, userId));
    userCooldownsCache.delete(userId);
    return true;
  } catch (error) {
    console.error(`Fehler beim Entfernen des User-Cooldowns ${userId}:`, error);
    userCooldownsCache.delete(userId);
    return false;
  }
}

export async function getUserCooldown(userId) {
  try {
    if (!db) {
      return userCooldownsCache.get(userId) || null;
    }
    const result = await db.select().from(userCooldowns).where(eq(userCooldowns.userId, userId)).limit(1);
    const cooldownEnd = result[0]?.cooldownEnd || null;
    if (cooldownEnd) {
      userCooldownsCache.set(userId, Number(cooldownEnd));
    }
    return cooldownEnd ? Number(cooldownEnd) : null;
  } catch (error) {
    console.error(`Fehler beim Abrufen des User-Cooldowns ${userId}:`, error);
    return userCooldownsCache.get(userId) || null;
  }
}

export async function getAllUserCooldowns() {
  try {
    if (!db) {
      return new Map(userCooldownsCache);
    }
    const result = await db.select().from(userCooldowns);
    const cooldownsMap = new Map();
    result.forEach(cooldown => {
      cooldownsMap.set(cooldown.userId, cooldown.cooldownEnd);
      userCooldownsCache.set(cooldown.userId, cooldown.cooldownEnd);
    });
    return cooldownsMap;
  } catch (error) {
    console.error('Fehler beim Abrufen aller User-Cooldowns:', error);
    return new Map(userCooldownsCache);
  }
}

export async function cleanupExpiredCooldowns() {
  try {
    const now = Date.now();
    
    // First, clean up the in-memory cache
    for (const [userId, cooldownEnd] of userCooldownsCache.entries()) {
      if (cooldownEnd < now) {
        userCooldownsCache.delete(userId);
      }
    }

    if (!db) return true;

    // Use a slightly more robust query or wrap in a try-catch to prevent bot crash
    // if the Neon control plane has temporary issues
    try {
      await db.delete(userCooldowns).where(lt(userCooldowns.cooldownEnd, now));
    } catch (dbError) {
      console.error('Datenbank-Fehler beim Aufräumen der Cooldowns (Neon Control Plane), Cache wurde trotzdem bereinigt:', dbError.message);
      return true;
    }

    return true;
  } catch (error) {
    console.error('Allgemeiner Fehler beim Aufräumen abgelaufener Cooldowns:', error);
    return false;
  }
}
