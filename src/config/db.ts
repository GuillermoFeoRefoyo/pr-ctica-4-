import { Collection, MongoClient } from "mongodb";
import type {AlumnoT, AsignaturaT} from "../models/types";


const client = new MongoClient("mongodb+srv://Guillermo:morales@cluster0.alwxhot.mongodb.net/");


let alumnosCollection: Collection<AlumnoT>;
let asignaturaCollection: Collection<AsignaturaT>;

export const connectDB = async () => {
    await client.connect();

    const db = client.db("Vicio");

    alumnosCollection = db.collection<AlumnoT>("alumno");


    asignaturaCollection=db.collection<AsignaturaT>("asignaturas");


    console.log("conectado al Mongo")
};


export const getAlumnosCollection = () =>{
    return alumnosCollection;
}

export const getAsignaturaCollection = () =>{
    return asignaturaCollection;
}
