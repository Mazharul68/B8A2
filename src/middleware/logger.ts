import type { NextFunction, Request, Response } from "express";
import fs from "fs"


const logger = (req: Request, _res: Response, next: NextFunction) => {
    const log = `\nMethod : ${req.method} | URL : ${req.url} Time : ${Date.now()}\n`;
    fs.appendFile("logger.txt", log, (err) => {
        if (err) console.log(err);
    })
    next();
}

export default logger;