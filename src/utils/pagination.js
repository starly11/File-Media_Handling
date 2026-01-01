
export const paginate = async (model, query = {}, options = {}) => {
    const page = Math.max(parseInt(options.page, 10) || 1, 1);
    const limit = Math.min(parseInt(options.limit, 10) || 10, 100);
    const skip = (page - 1) * limit;

    const mongoQuery = model.find(query);

    if (options.select) {
        mongoQuery.select(options.select);
    }

    if (options.populate) {
        mongoQuery.populate(options.populate);
    }

    if (options.sort) {
        mongoQuery.sort(options.sort);
    }

    const [results, total] = await Promise.all([
        mongoQuery.skip(skip).limit(limit).lean().exec(),
        model.countDocuments(query)
    ]);

    const totalPages = Math.ceil(total / limit);

    return {
        data: results,
        pagination: {
            currentPage: page,
            resultsPerPage: limit,
            totalResults: total,
            totalPages,
            hasNextPage: page < totalPages,
            hasPrevPage: page > 1,
            nextPage: page < totalPages ? page + 1 : null,
            prevPage: page > 1 ? page - 1 : null
        }
    };
};











//======================== USE CASE HOW TO USE=======================
// import { paginate } from "../utils/paginate.js";
// import User from "../models/User.js";

// export const getUsers = async (req, res, next) => {
//     try {
//         const result = await paginate(
//             User,
//             {},
//             {
//                 page: req.query.page,
//                 limit: req.query.limit,
//                 sort: "-createdAt",
//                 select: "name email",
//             }
//         );

//         res.json(result);
//     } catch (err) {
//         next(err);
//     }
// };