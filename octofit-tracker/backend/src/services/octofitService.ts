import { isValidObjectId, Types } from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

const activityPointFactors: Record<string, number> = {
  run: 2,
  cycle: 1.5,
  strength: 1.5,
  walk: 1,
};

function httpError(status: number, message: string) {
  return Object.assign(new Error(message), { status });
}

function asRecord(input: unknown): Record<string, unknown> {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw httpError(400, 'Request body must be an object');
  }
  return input as Record<string, unknown>;
}

function requiredString(record: Record<string, unknown>, key: string) {
  const value = record[key];
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw httpError(400, `${key} is required`);
  }
  return value;
}

function positiveNumber(record: Record<string, unknown>, key: string) {
  const value = record[key];
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    throw httpError(400, `${key} must be a positive number`);
  }
  return value;
}

function validObjectId(value: string) {
  if (!isValidObjectId(value)) {
    throw httpError(400, 'Invalid object id');
  }
  return value;
}

function activityPoints(type: string, minutes: number) {
  return Math.round(minutes * (activityPointFactors[type] ?? 1));
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  const record = asRecord(input);
  const userId = validObjectId(requiredString(record, 'userId'));
  const teamId = validObjectId(requiredString(record, 'teamId'));
  const type = requiredString(record, 'type');
  const minutes = positiveNumber(record, 'minutes');
  const [user, team] = await Promise.all([User.exists({ _id: userId }), Team.exists({ _id: teamId })]);
  if (!user || !team) {
    throw httpError(400, 'Activity references an unknown user or team');
  }
  const activity = await Activity.create({
    user: userId,
    team: teamId,
    type,
    minutes,
    points: activityPoints(type, minutes),
    occurredAt: new Date(),
  });
  return activity.toObject();
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  const record = asRecord(input);
  const name = requiredString(record, 'name');
  const mascot = requiredString(record, 'mascot');
  const members = record.members === undefined ? [] : record.members;
  if (!Array.isArray(members)) {
    throw httpError(400, 'members must be an array');
  }
  const memberIds = members.map((member) => {
    if (typeof member !== 'string') throw httpError(400, 'members must contain object ids');
    return validObjectId(member);
  });
  if (memberIds.length > 0) {
    const existingMembers = await User.find({ _id: { $in: memberIds } }).select('_id').lean();
    if (existingMembers.length !== memberIds.length) {
      throw httpError(400, 'Team references an unknown member');
    }
  }
  const team = await Team.create({ name, mascot, members: memberIds });
  return team.toObject();
}

export async function getLeaderboard() {
  const [teams, totals] = await Promise.all([
    Team.find().lean(),
    Activity.aggregate<{ _id: Types.ObjectId; totalPoints: number }>([
      { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
    ]),
  ]);
  const pointsByTeam = new Map(totals.map((entry) => [entry._id.toString(), entry.totalPoints]));
  return teams
    .map((team) => ({
      teamName: team.name,
      totalPoints: pointsByTeam.get(team._id.toString()) ?? 0,
    }))
    .sort((left, right) => right.totalPoints - left.totalPoints || left.teamName.localeCompare(right.teamName))
    .map((entry, index) => ({ ...entry, rank: index + 1 }));
}

function activityFocus(type: string | undefined) {
  if (!type) return undefined;
  if (type === 'strength') return 'strength';
  if (['run', 'walk', 'cycle'].includes(type)) return 'endurance';
  return type;
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail }).lean();
  if (!user) {
    throw httpError(404, 'User not found');
  }
  const recentActivity = await Activity.find({ user: user._id }).sort({ occurredAt: -1 }).limit(1).lean();
  const workouts = await Workout.find().lean();
  const recentFocus = activityFocus(recentActivity[0]?.type);
  const goal = user.fitnessGoal;
  const score = (focus: string) => {
    if (focus === goal) return 2;
    if (focus === recentFocus) return 1;
    return 0;
  };
  return workouts
    .sort((left, right) => score(right.focus) - score(left.focus))
    .map((workout) => {
      let reason = 'A complementary workout suggestion.';
      if (workout.focus === goal) reason = `Matches your ${goal} fitness goal.`;
      else if (workout.focus === recentFocus) reason = `Matches your recent ${recentActivity[0]?.type} activity.`;
      return { ...workout, reason };
    });
}

export { User };
